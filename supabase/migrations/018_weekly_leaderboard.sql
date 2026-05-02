-- ============================================================
-- CalcMaster — Migração 018
-- Ranking semanal (top 50) + bônus automático para o vencedor
-- da semana anterior (200 XP, idempotente).
--
-- Reset semanal: segunda 00:00 UTC (~21h domingo BR).
-- ============================================================

-- ─────────────────────────────────────────
-- 1. Permitir nova reason em xp_transactions
-- ─────────────────────────────────────────

ALTER TABLE public.xp_transactions
  DROP CONSTRAINT IF EXISTS xp_transactions_reason_check;

ALTER TABLE public.xp_transactions
  ADD CONSTRAINT xp_transactions_reason_check
  CHECK (reason IN (
    'lesson_complete',
    'module_complete',
    'streak_daily',
    'speed_challenge',
    'speed_personal_best',
    'perfect_score',
    'review_complete',
    'achievement_unlock',
    'technique_pick_correct',
    'phase_quiz_complete',
    'phase_quiz_time_bonus',
    'weekly_winner_bonus'
  ));

-- ─────────────────────────────────────────
-- 2. Helpers
-- ─────────────────────────────────────────

-- Segunda-feira UTC da semana de `ts` (date_trunc 'week' = segunda ISO)
CREATE OR REPLACE FUNCTION public.week_start_utc(ts timestamptz DEFAULT now())
RETURNS date
LANGUAGE sql IMMUTABLE AS $$
  SELECT (date_trunc('week', ts AT TIME ZONE 'UTC'))::date
$$;

-- Replica getLevelFromXP do front (LEVELS em src/constants/xp-rules.ts)
CREATE OR REPLACE FUNCTION public.level_from_xp(xp integer)
RETURNS integer
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN xp >= 15000 THEN 8
    WHEN xp >=  8000 THEN 7
    WHEN xp >=  4000 THEN 6
    WHEN xp >=  2000 THEN 5
    WHEN xp >=  1000 THEN 4
    WHEN xp >=   500 THEN 3
    WHEN xp >=   200 THEN 2
    ELSE 1
  END;
$$;

-- ─────────────────────────────────────────
-- 3. Tabela de vencedores semanais (1 linha por semana)
-- ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.weekly_winners (
  week_start    date PRIMARY KEY,
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  xp_week       integer NOT NULL,
  bonus_amount  integer NOT NULL DEFAULT 200,
  created_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.weekly_winners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "weekly_winners_select_auth" ON public.weekly_winners;
CREATE POLICY "weekly_winners_select_auth" ON public.weekly_winners
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- ─────────────────────────────────────────
-- 4. RPC: ranking semanal (top 50, semana atual)
-- SECURITY DEFINER para contornar RLS de xp_transactions.
-- ─────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_weekly_leaderboard()
RETURNS TABLE(
  user_id      uuid,
  display_name text,
  email        text,
  level        integer,
  xp_week      integer,
  rank         integer
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH wk AS (
    SELECT
      x.user_id,
      SUM(x.amount)::int AS xp_week
    FROM public.xp_transactions x
    WHERE x.created_at >= public.week_start_utc()
      AND x.created_at <  public.week_start_utc() + INTERVAL '7 days'
    GROUP BY x.user_id
    HAVING SUM(x.amount) > 0
  )
  SELECT
    p.id,
    p.display_name,
    p.email,
    p.level,
    wk.xp_week,
    (ROW_NUMBER() OVER (ORDER BY wk.xp_week DESC, p.id))::int AS rank
  FROM wk
  JOIN public.profiles p ON p.id = wk.user_id
  ORDER BY wk.xp_week DESC, p.id
  LIMIT 50;
$$;

GRANT EXECUTE ON FUNCTION public.get_weekly_leaderboard() TO authenticated;

-- Posição/XP do usuário corrente (mesmo fora do top 50)
CREATE OR REPLACE FUNCTION public.get_my_weekly_rank()
RETURNS TABLE(xp_week integer, rank integer, total_players integer)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH wk AS (
    SELECT
      x.user_id,
      SUM(x.amount)::int AS xp_week
    FROM public.xp_transactions x
    WHERE x.created_at >= public.week_start_utc()
      AND x.created_at <  public.week_start_utc() + INTERVAL '7 days'
    GROUP BY x.user_id
    HAVING SUM(x.amount) > 0
  ),
  ranked AS (
    SELECT user_id, xp_week,
           (ROW_NUMBER() OVER (ORDER BY xp_week DESC, user_id))::int AS rank
    FROM wk
  )
  SELECT
    COALESCE((SELECT xp_week FROM ranked WHERE user_id = auth.uid()), 0) AS xp_week,
    (SELECT rank    FROM ranked WHERE user_id = auth.uid())              AS rank,
    (SELECT COUNT(*)::int FROM ranked)                                   AS total_players;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_weekly_rank() TO authenticated;

-- ─────────────────────────────────────────
-- 5. RPC: fechar a semana anterior + creditar bônus de 200 XP
-- ao vencedor (idempotente — ON CONFLICT na PK week_start).
-- Qualquer usuário autenticado pode chamar; a função decide
-- se há trabalho a fazer.
-- ─────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.close_previous_week()
RETURNS TABLE(
  week_start    date,
  winner_id     uuid,
  display_name  text,
  xp_week       integer,
  bonus_amount  integer,
  was_new       boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prev    date := public.week_start_utc() - INTERVAL '7 days';
  v_winner  uuid;
  v_xp      integer;
  v_existing public.weekly_winners%ROWTYPE;
BEGIN
  SELECT * INTO v_existing FROM public.weekly_winners w WHERE w.week_start = v_prev;

  IF FOUND THEN
    RETURN QUERY
      SELECT v_existing.week_start, v_existing.user_id,
             p.display_name, v_existing.xp_week, v_existing.bonus_amount, false
      FROM public.profiles p WHERE p.id = v_existing.user_id;
    RETURN;
  END IF;

  -- Detecta vencedor da semana anterior
  SELECT x.user_id, SUM(x.amount)::int
    INTO v_winner, v_xp
  FROM public.xp_transactions x
  WHERE x.created_at >= v_prev
    AND x.created_at <  v_prev + INTERVAL '7 days'
    AND x.reason <> 'weekly_winner_bonus'
  GROUP BY x.user_id
  ORDER BY SUM(x.amount) DESC, x.user_id
  LIMIT 1;

  IF v_winner IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.weekly_winners(week_start, user_id, xp_week, bonus_amount)
  VALUES (v_prev, v_winner, v_xp, 200)
  ON CONFLICT (week_start) DO NOTHING;

  -- Credita bônus: registra transação + atualiza profile
  INSERT INTO public.xp_transactions(user_id, amount, reason, reference_id)
  VALUES (v_winner, 200, 'weekly_winner_bonus', NULL);

  UPDATE public.profiles
     SET xp_total = xp_total + 200,
         level    = public.level_from_xp(xp_total + 200)
   WHERE id = v_winner;

  RETURN QUERY
    SELECT v_prev, v_winner, p.display_name, v_xp, 200, true
    FROM public.profiles p WHERE p.id = v_winner;
END $$;

GRANT EXECUTE ON FUNCTION public.close_previous_week() TO authenticated;
