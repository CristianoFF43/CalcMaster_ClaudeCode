-- ============================================================
-- 020_secure_plan_xp_rpcs.sql
-- Fecha vetores de auto-promoção de plano e cheat de XP
-- movendo escritas client-side para RPCs SECURITY DEFINER.
--
-- Contexto: 019 revogou UPDATE nas colunas de assinatura, mas
-- `plan`, `xp_total` e `level` ainda eram editáveis pelo cliente.
-- Esta migration:
--   1. Cria sync_profile_plan() — recomputa o plano a partir do
--      estado da assinatura (mesma lógica de subscription-access.ts)
--      e faz UPDATE somente se justificado. Nenhum input do cliente.
--   2. Cria award_xp() — valida amount/reason, insere xp_transaction
--      e incrementa xp_total/level atomicamente.
--   3. Revoga UPDATE (plan, xp_total, level) do cliente.
--   4. Concede EXECUTE nas duas funções ao authenticated.
-- ============================================================

-- ─── 1) sync_profile_plan ────────────────────────────────────
-- Porta fiel de resolveEffectivePlan + hasPlusGracePeriodPassed
-- + shouldDowngradeManagedPlan de src/lib/subscription-access.ts.
-- Retorna o plano resultante como TEXT.

CREATE OR REPLACE FUNCTION public.sync_profile_plan()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid                     UUID;
  v_plan                    TEXT;
  v_subscription_status     TEXT;
  v_subscription_plan       TEXT;
  v_subscription_started_at TIMESTAMPTZ;
  v_subscription_expires_at TIMESTAMPTZ;
  v_cakto_last_offer_id     TEXT;
  v_now                     TIMESTAMPTZ;
  v_has_future_expiry       BOOLEAN;
  v_has_managed             BOOLEAN;
  v_has_paid_access         BOOLEAN;
  v_should_downgrade        BOOLEAN;
  v_grace_passed            BOOLEAN;
  v_resolved_plan           TEXT;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  v_now := now();

  SELECT
    plan,
    subscription_status,
    subscription_plan,
    subscription_started_at,
    subscription_expires_at,
    cakto_last_offer_id
  INTO
    v_plan,
    v_subscription_status,
    v_subscription_plan,
    v_subscription_started_at,
    v_subscription_expires_at,
    v_cakto_last_offer_id
  FROM public.profiles
  WHERE id = v_uid;

  -- Normaliza plan (hasManagedSubscription usa campos, não plan)
  IF v_plan NOT IN ('pro', 'plus', 'started') THEN
    v_plan := 'started';
  END IF;

  -- hasManagedSubscription
  v_has_managed :=
    v_subscription_status IN ('active', 'cancelled', 'expired')
    OR v_subscription_plan       IS NOT NULL
    OR v_subscription_started_at IS NOT NULL
    OR v_subscription_expires_at IS NOT NULL
    OR v_cakto_last_offer_id     IS NOT NULL;

  -- hasFutureExpiry
  v_has_future_expiry :=
    v_subscription_expires_at IS NOT NULL
    AND v_subscription_expires_at > v_now;

  -- hasPaidSubscriptionAccess: status active|cancelled AND futureExpiry
  v_has_paid_access :=
    v_subscription_status IN ('active', 'cancelled')
    AND v_has_future_expiry;

  -- shouldDowngradeManagedPlan
  IF NOT v_has_managed THEN
    v_should_downgrade := FALSE;
  ELSIF v_subscription_status = 'active' THEN
    v_should_downgrade := FALSE;
  ELSIF v_subscription_status = 'cancelled' THEN
    v_should_downgrade := NOT v_has_future_expiry;
  ELSE
    v_should_downgrade := TRUE;
  END IF;

  -- hasPlusGracePeriodPassed: 7 dias desde subscription_started_at
  v_grace_passed :=
    v_subscription_started_at IS NOT NULL
    AND (v_now - v_subscription_started_at) >= INTERVAL '7 days';

  -- resolveEffectivePlan
  IF v_has_paid_access THEN
    v_resolved_plan := CASE WHEN v_grace_passed THEN 'plus' ELSE 'pro' END;
  ELSIF v_should_downgrade THEN
    v_resolved_plan := 'started';
  ELSE
    v_resolved_plan := v_plan;
  END IF;

  -- Só escreve se o plano mudou (evita writes desnecessários)
  UPDATE public.profiles
  SET plan = v_resolved_plan
  WHERE id = v_uid AND plan IS DISTINCT FROM v_resolved_plan;

  RETURN v_resolved_plan;
END;
$$;

-- ─── 2) award_xp ─────────────────────────────────────────────
-- Valida, insere xp_transaction e incrementa xp_total/level
-- atomicamente. Retorna { xp_total, level, leveled_up }.
-- Idempotente por (user_id, reason, reference_id) quando
-- reference_id não é NULL.

CREATE OR REPLACE FUNCTION public.award_xp(
  p_amount       INT,
  p_reason       TEXT,
  p_reference_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid       UUID;
  v_old_xp    INT;
  v_old_level INT;
  v_new_xp    INT;
  v_new_level INT;
  v_exists    BOOLEAN;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Valida amount
  IF p_amount < 0 OR p_amount > 1000 THEN
    RAISE EXCEPTION 'p_amount out of valid range (0..1000): %', p_amount;
  END IF;

  -- Valida reason contra constraint existente em xp_transactions
  IF p_reason NOT IN (
    'lesson_complete', 'module_complete', 'streak_daily',
    'speed_challenge', 'speed_personal_best', 'perfect_score',
    'review_complete', 'achievement_unlock', 'technique_pick_correct',
    'phase_quiz_complete', 'phase_quiz_time_bonus', 'weekly_winner_bonus'
  ) THEN
    RAISE EXCEPTION 'Invalid p_reason: %', p_reason;
  END IF;

  -- Idempotência: se já existe (user_id, reason, reference_id), retorna estado atual
  IF p_reference_id IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.xp_transactions
      WHERE user_id = v_uid
        AND reason = p_reason
        AND reference_id = p_reference_id
    ) INTO v_exists;

    IF v_exists THEN
      SELECT xp_total, level INTO v_old_xp, v_old_level
      FROM public.profiles WHERE id = v_uid;
      RETURN jsonb_build_object(
        'xp_total',   COALESCE(v_old_xp, 0),
        'level',      COALESCE(v_old_level, 1),
        'leveled_up', false
      );
    END IF;
  END IF;

  -- Lê estado atual do perfil
  SELECT xp_total, level INTO v_old_xp, v_old_level
  FROM public.profiles WHERE id = v_uid;

  -- Insere transação
  INSERT INTO public.xp_transactions (user_id, amount, reason, reference_id)
  VALUES (v_uid, p_amount, p_reason, p_reference_id);

  -- Incrementa e recalcula nível (usa level_from_xp de 018)
  v_new_xp    := COALESCE(v_old_xp, 0) + p_amount;
  v_new_level := public.level_from_xp(v_new_xp);

  UPDATE public.profiles
  SET xp_total = v_new_xp, level = v_new_level
  WHERE id = v_uid;

  RETURN jsonb_build_object(
    'xp_total',   v_new_xp,
    'level',      v_new_level,
    'leveled_up', v_new_level > COALESCE(v_old_level, 1)
  );
END;
$$;

-- ─── 3) Revoga UPDATE nas colunas sensíveis de profiles ──────
-- Após esta migration, clientes authenticated/anon não podem
-- alterar plan, xp_total ou level diretamente — apenas via RPC.
REVOKE UPDATE (plan, xp_total, level) ON public.profiles FROM authenticated, anon, public;

-- ─── 4) Concede EXECUTE nas RPCs ao authenticated ────────────
GRANT EXECUTE ON FUNCTION public.sync_profile_plan()                  TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_xp(INT, TEXT, UUID)            TO authenticated;
