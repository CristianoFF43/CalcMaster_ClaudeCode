-- ============================================================
-- CalcMaster — RLS Policies
-- Todas as tabelas com RLS habilitado — sem exceção
-- ============================================================

-- ─────────────────────────────────────────
-- PROFILES
-- ─────────────────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (id = auth.uid());

-- Admin pode ler qualquer perfil (necessário para o painel admin listar usuários)
CREATE POLICY "profiles_select_admin" ON public.profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- ─────────────────────────────────────────
-- USER_ROLES
-- ─────────────────────────────────────────
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_roles_select_own" ON public.user_roles
  FOR SELECT USING (user_id = auth.uid());

-- Apenas service role pode inserir/atualizar roles (via Edge Functions)

-- ─────────────────────────────────────────
-- ENTITLEMENTS
-- ─────────────────────────────────────────
ALTER TABLE public.entitlements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "entitlements_select_own" ON public.entitlements
  FOR SELECT USING (email = auth.email());

-- Apenas service role pode inserir/atualizar entitlements (via Edge Functions)

-- ─────────────────────────────────────────
-- MODULES
-- Leitura: publicado E (gratuito OU entitlement ativo)
-- ─────────────────────────────────────────
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "modules_select_published" ON public.modules
  FOR SELECT USING (
    is_published = true
    AND (
      is_free = true
      OR EXISTS (
        SELECT 1 FROM public.entitlements e
        WHERE e.email = auth.email()
          AND e.status = 'active'
          AND (e.ends_at IS NULL OR e.ends_at > NOW())
      )
    )
  );

-- Admin pode ver todos os módulos (incluindo não publicados)
CREATE POLICY "modules_select_admin" ON public.modules
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

CREATE POLICY "modules_all_admin" ON public.modules
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- ─────────────────────────────────────────
-- LESSONS
-- Leitura: módulo pai acessível
-- ─────────────────────────────────────────
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lessons_select_if_module_accessible" ON public.lessons
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.modules m
      WHERE m.id = module_id
        AND m.is_published = true
        AND (
          m.is_free = true
          OR EXISTS (
            SELECT 1 FROM public.entitlements e
            WHERE e.email = auth.email()
              AND e.status = 'active'
              AND (e.ends_at IS NULL OR e.ends_at > NOW())
          )
        )
    )
  );

CREATE POLICY "lessons_all_admin" ON public.lessons
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- ─────────────────────────────────────────
-- EXERCISES
-- ─────────────────────────────────────────
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;

CREATE POLICY "exercises_select_if_lesson_accessible" ON public.exercises
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.lessons l
      JOIN public.modules m ON m.id = l.module_id
      WHERE l.id = lesson_id
        AND m.is_published = true
        AND (
          m.is_free = true
          OR EXISTS (
            SELECT 1 FROM public.entitlements e
            WHERE e.email = auth.email()
              AND e.status = 'active'
              AND (e.ends_at IS NULL OR e.ends_at > NOW())
          )
        )
    )
  );

CREATE POLICY "exercises_all_admin" ON public.exercises
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- ─────────────────────────────────────────
-- USER_PROGRESS
-- ─────────────────────────────────────────
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "progress_select_own" ON public.user_progress
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "progress_insert_own" ON public.user_progress
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "progress_update_own" ON public.user_progress
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "progress_select_admin" ON public.user_progress
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- ─────────────────────────────────────────
-- MASTERY_CHECKS
-- ─────────────────────────────────────────
ALTER TABLE public.mastery_checks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mastery_own" ON public.mastery_checks
  USING (user_id = auth.uid());

CREATE POLICY "mastery_insert_own" ON public.mastery_checks
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- ─────────────────────────────────────────
-- SPACED_REPETITION
-- ─────────────────────────────────────────
ALTER TABLE public.spaced_repetition ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sr_select_own" ON public.spaced_repetition
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "sr_insert_own" ON public.spaced_repetition
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "sr_update_own" ON public.spaced_repetition
  FOR UPDATE USING (user_id = auth.uid());

-- ─────────────────────────────────────────
-- XP_TRANSACTIONS
-- ─────────────────────────────────────────
ALTER TABLE public.xp_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "xp_select_own" ON public.xp_transactions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "xp_insert_own" ON public.xp_transactions
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "xp_select_admin" ON public.xp_transactions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- ─────────────────────────────────────────
-- ACHIEVEMENTS
-- ─────────────────────────────────────────
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

-- Todos os usuários autenticados podem ler conquistas ativas
CREATE POLICY "achievements_select_active" ON public.achievements
  FOR SELECT USING (is_active = true AND auth.uid() IS NOT NULL);

CREATE POLICY "achievements_all_admin" ON public.achievements
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- ─────────────────────────────────────────
-- USER_ACHIEVEMENTS
-- ─────────────────────────────────────────
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_achievements_select_own" ON public.user_achievements
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "user_achievements_insert_own" ON public.user_achievements
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Admin pode ler conquistas de qualquer usuário (modal de progresso no admin)
CREATE POLICY "user_achievements_select_admin" ON public.user_achievements
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- ─────────────────────────────────────────
-- AUDIT_LOGS
-- Somente admin pode ler — service role escreve
-- ─────────────────────────────────────────
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audit_admin_only" ON public.audit_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );
