-- ============================================================
-- CalcMaster — Migration 001: Schema inicial completo
-- Execute com: supabase db push
-- ============================================================

-- Extensões
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────
-- 1. PROFILES
-- ─────────────────────────────────────────
CREATE TABLE public.profiles (
  id                  UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name        TEXT,
  email               TEXT,
  plan                TEXT NOT NULL DEFAULT 'free'
                      CHECK (plan IN ('free', 'premium')),
  xp_total            INT NOT NULL DEFAULT 0,
  level               INT NOT NULL DEFAULT 1,
  streak_current      INT NOT NULL DEFAULT 0,
  streak_max          INT NOT NULL DEFAULT 0,
  streak_freeze_count INT NOT NULL DEFAULT 0,
  last_activity_date  DATE,
  onboarding_done     BOOLEAN DEFAULT false,
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);

-- Trigger: atualiza updated_at automaticamente
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Trigger: cria perfil automaticamente ao criar usuário auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  -- Atribui role padrão
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─────────────────────────────────────────
-- 2. USER_ROLES
-- ─────────────────────────────────────────
CREATE TABLE public.user_roles (
  user_id  UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role     TEXT NOT NULL CHECK (role IN ('user', 'admin')),
  PRIMARY KEY (user_id, role)
);

-- ─────────────────────────────────────────
-- 3. ENTITLEMENTS
-- ─────────────────────────────────────────
CREATE TABLE public.entitlements (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID REFERENCES auth.users(id),
  email             TEXT NOT NULL,
  provider          TEXT NOT NULL
                    CHECK (provider IN ('cakto','hotmart','kiwify','ticto','stripe')),
  external_order_id TEXT NOT NULL,
  plan_id           TEXT,
  status            TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','inactive','refunded','chargeback','expired')),
  starts_at         TIMESTAMPTZ DEFAULT now(),
  ends_at           TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),
  UNIQUE(provider, external_order_id)
);

CREATE INDEX idx_entitlements_email_status ON public.entitlements(email, status);

CREATE TRIGGER entitlements_updated_at
  BEFORE UPDATE ON public.entitlements
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ─────────────────────────────────────────
-- 4. MODULES
-- ─────────────────────────────────────────
CREATE TABLE public.modules (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  description  TEXT,
  phase        INT NOT NULL CHECK (phase BETWEEN 0 AND 4),
  order_index  INT NOT NULL,
  system       TEXT NOT NULL CHECK (system IN ('trachtenberg','vedic','mixed','foundations')),
  technique    TEXT,
  is_free      BOOLEAN DEFAULT false,
  is_published BOOLEAN DEFAULT false,
  xp_reward    INT DEFAULT 50,
  icon_url     TEXT,
  prerequisites UUID[],
  created_at   TIMESTAMPTZ DEFAULT now(),
  updated_at   TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_modules_phase_order ON public.modules(phase, order_index);

CREATE TRIGGER modules_updated_at
  BEFORE UPDATE ON public.modules
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ─────────────────────────────────────────
-- 5. LESSONS
-- ─────────────────────────────────────────
CREATE TABLE public.lessons (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id      UUID REFERENCES public.modules(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  stage          INT NOT NULL CHECK (stage BETWEEN 1 AND 5),
  -- 1=Aprender, 2=Prática Guiada, 3=Prática Independente,
  -- 4=Speed Challenge, 5=Prática Mista
  order_index    INT NOT NULL,
  estimated_min  INT DEFAULT 5,
  xp_reward      INT DEFAULT 20,
  config         JSONB,
  is_published   BOOLEAN DEFAULT false,
  created_at     TIMESTAMPTZ DEFAULT now()
);

-- ─────────────────────────────────────────
-- 6. EXERCISES
-- ─────────────────────────────────────────
-- IMPORTANTE: não armazena operandos — o gerador os cria dinamicamente.
-- Armazena apenas configuração do tipo de exercício.
CREATE TABLE public.exercises (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id     UUID REFERENCES public.lessons(id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN (
                  'step_by_step',
                  'fill_step',
                  'full_answer',
                  'technique_pick',
                  'speed'
                )),
  technique     TEXT NOT NULL,
  difficulty    INT DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 5),
  -- config: { requires_carry, digit_count, operand_range, step_to_fill?,
  --           explanation_template, error_hint_template }
  config        JSONB NOT NULL,
  order_index   INT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT now()
);

-- ─────────────────────────────────────────
-- 7. USER_PROGRESS
-- ─────────────────────────────────────────
CREATE TABLE public.user_progress (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  module_id       UUID REFERENCES public.modules(id),
  lesson_id       UUID REFERENCES public.lessons(id),
  status          TEXT NOT NULL DEFAULT 'locked'
                  CHECK (status IN ('locked','available','in_progress','completed','mastered')),
  accuracy        NUMERIC(5,2) DEFAULT 0,
  best_time       INT,
  attempts        INT DEFAULT 0,
  sessions_count  INT DEFAULT 0,
  last_session_at TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  updated_at      TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, lesson_id)
);

CREATE INDEX idx_progress_user_module ON public.user_progress(user_id, module_id);

CREATE TRIGGER user_progress_updated_at
  BEFORE UPDATE ON public.user_progress
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ─────────────────────────────────────────
-- 8. MASTERY_CHECKS
-- ─────────────────────────────────────────
CREATE TABLE public.mastery_checks (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  module_id        UUID REFERENCES public.modules(id),
  check_date       DATE NOT NULL,
  accuracy         NUMERIC(5,2),
  avg_time_ms      INT,
  is_mixed_session BOOLEAN DEFAULT false,
  passed           BOOLEAN DEFAULT false,
  created_at       TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_mastery_user_module ON public.mastery_checks(user_id, module_id);

-- ─────────────────────────────────────────
-- 9. SPACED_REPETITION
-- ─────────────────────────────────────────
CREATE TABLE public.spaced_repetition (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  module_id      UUID REFERENCES public.modules(id),
  interval_days  INT DEFAULT 1,
  ease_factor    NUMERIC(4,2) DEFAULT 2.5,
  repetitions    INT DEFAULT 0,
  next_review_at DATE NOT NULL,
  last_accuracy  NUMERIC(5,2),
  updated_at     TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, module_id)
);

CREATE INDEX idx_sr_user_next ON public.spaced_repetition(user_id, next_review_at);

CREATE TRIGGER spaced_repetition_updated_at
  BEFORE UPDATE ON public.spaced_repetition
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ─────────────────────────────────────────
-- 10. XP_TRANSACTIONS
-- ─────────────────────────────────────────
CREATE TABLE public.xp_transactions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  amount       INT NOT NULL,
  reason       TEXT NOT NULL CHECK (reason IN (
                 'lesson_complete','module_complete','streak_daily',
                 'speed_challenge','speed_personal_best','perfect_score',
                 'review_complete','achievement_unlock','technique_pick_correct'
               )),
  reference_id UUID,
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_xp_user_date ON public.xp_transactions(user_id, created_at);

-- ─────────────────────────────────────────
-- 11. ACHIEVEMENTS
-- ─────────────────────────────────────────
CREATE TABLE public.achievements (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  description TEXT NOT NULL,
  icon_url    TEXT,
  category    TEXT NOT NULL CHECK (category IN (
                'streak','xp','speed','accuracy','completion','special','technique'
              )),
  rule_type   TEXT NOT NULL,
  rule_value  INT NOT NULL,
  xp_reward   INT DEFAULT 100,
  is_active   BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- ─────────────────────────────────────────
-- 12. USER_ACHIEVEMENTS
-- ─────────────────────────────────────────
CREATE TABLE public.user_achievements (
  user_id        UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id UUID REFERENCES public.achievements(id),
  unlocked_at    TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);

-- ─────────────────────────────────────────
-- 13. AUDIT_LOGS
-- ─────────────────────────────────────────
CREATE TABLE public.audit_logs (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id   UUID REFERENCES auth.users(id),
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL,
  entity_id  UUID,
  meta       JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_audit_actor ON public.audit_logs(actor_id, created_at);
CREATE INDEX idx_audit_action ON public.audit_logs(action, created_at);
