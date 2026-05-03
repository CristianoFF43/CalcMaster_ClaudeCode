-- ============================================================
-- 019_security_hardening.sql
-- Defensive RLS hardening — idempotente.
--
-- Contexto: 001_initial.sql criou as tabelas mas NÃO habilitou
-- ROW LEVEL SECURITY nem criou policies próprias. Migrations
-- posteriores (011, 015, 017) adicionaram CREATE POLICY mas
-- policies sem RLS habilitado são inertes — qualquer usuário
-- autenticado pode ler/escrever dados de qualquer outro.
--
-- Esta migration:
--   1. Habilita RLS em todas as tabelas com dados por-usuário
--   2. Garante policies "own-row" para SELECT/INSERT/UPDATE/DELETE
--   3. REVOGA UPDATE em colunas de pagamento (só webhook/service_role)
--   4. Adiciona policy de escrita admin para tabelas de catálogo
--
-- Service role bypassa RLS automaticamente — webhooks Cakto seguem
-- funcionando. Triggers SECURITY DEFINER (handle_new_user,
-- sync_plan_from_subscription, link_pending_webhook_events) também.
-- ============================================================

-- ─── 1) ENABLE ROW LEVEL SECURITY (idempotente) ──────────────
ALTER TABLE public.profiles            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progress       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_transactions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spaced_repetition   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mastery_checks      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements        ENABLE ROW LEVEL SECURITY;

-- ─── 2) profiles: usuário lê/atualiza só o próprio ───────────
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Admin pode atualizar qualquer profile (gestão de usuários no painel)
DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;
CREATE POLICY "profiles_update_admin" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- profiles_select_admin já existe (migration 015)

-- ─── 3) Proteção coluna a coluna em profiles ─────────────────
-- Bloqueia o cliente de mexer em colunas de assinatura/pagamento.
-- service_role (webhook Cakto) NÃO é afetado por GRANTs de coluna.
REVOKE UPDATE (
  subscription_status,
  subscription_plan,
  subscription_started_at,
  subscription_expires_at,
  cakto_customer_id,
  cakto_subscription_id,
  cakto_last_offer_id
) ON public.profiles FROM authenticated, anon, public;

-- NOTA: a coluna `plan` continua editável pelo cliente porque o
-- AuthContext faz upgrade preguiçoso pro→plus quando a janela
-- anti-reembolso expira. Para hardening completo dessa coluna,
-- mover esse upgrade para uma RPC SECURITY DEFINER em sessão futura.

-- ─── 4) user_progress: own-row CRUD ──────────────────────────
DROP POLICY IF EXISTS "user_progress_select_own" ON public.user_progress;
CREATE POLICY "user_progress_select_own" ON public.user_progress
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "user_progress_insert_own" ON public.user_progress;
CREATE POLICY "user_progress_insert_own" ON public.user_progress
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "user_progress_update_own" ON public.user_progress;
CREATE POLICY "user_progress_update_own" ON public.user_progress
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "user_progress_delete_own" ON public.user_progress;
CREATE POLICY "user_progress_delete_own" ON public.user_progress
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- ─── 5) xp_transactions: own select+insert; histórico imutável ─
DROP POLICY IF EXISTS "xp_transactions_select_own" ON public.xp_transactions;
CREATE POLICY "xp_transactions_select_own" ON public.xp_transactions
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "xp_transactions_insert_own" ON public.xp_transactions;
CREATE POLICY "xp_transactions_insert_own" ON public.xp_transactions
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- (sem UPDATE/DELETE para usuários comuns — auditoria preservada)

-- ─── 6) user_achievements: own select+insert ─────────────────
DROP POLICY IF EXISTS "user_achievements_select_own" ON public.user_achievements;
CREATE POLICY "user_achievements_select_own" ON public.user_achievements
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "user_achievements_insert_own" ON public.user_achievements;
CREATE POLICY "user_achievements_insert_own" ON public.user_achievements
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- ─── 7) spaced_repetition: own-row CRUD ──────────────────────
DROP POLICY IF EXISTS "spaced_repetition_select_own" ON public.spaced_repetition;
CREATE POLICY "spaced_repetition_select_own" ON public.spaced_repetition
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "spaced_repetition_insert_own" ON public.spaced_repetition;
CREATE POLICY "spaced_repetition_insert_own" ON public.spaced_repetition
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "spaced_repetition_update_own" ON public.spaced_repetition;
CREATE POLICY "spaced_repetition_update_own" ON public.spaced_repetition
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "spaced_repetition_delete_own" ON public.spaced_repetition;
CREATE POLICY "spaced_repetition_delete_own" ON public.spaced_repetition
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- ─── 8) mastery_checks: own select+insert (imutável) ─────────
DROP POLICY IF EXISTS "mastery_checks_select_own" ON public.mastery_checks;
CREATE POLICY "mastery_checks_select_own" ON public.mastery_checks
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "mastery_checks_insert_own" ON public.mastery_checks;
CREATE POLICY "mastery_checks_insert_own" ON public.mastery_checks
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- ─── 9) Catálogo (modules/lessons/exercises): admin escreve ──
-- Policies de SELECT já existem em 011 (gating por plano).
-- Aqui adicionamos apenas escrita restrita a admin.
DROP POLICY IF EXISTS "modules_admin_write" ON public.modules;
CREATE POLICY "modules_admin_write" ON public.modules
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "lessons_admin_write" ON public.lessons;
CREATE POLICY "lessons_admin_write" ON public.lessons
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "exercises_admin_write" ON public.exercises;
CREATE POLICY "exercises_admin_write" ON public.exercises
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- ─── 10) achievements: catálogo público para autenticados ────
DROP POLICY IF EXISTS "achievements_select_auth" ON public.achievements;
CREATE POLICY "achievements_select_auth" ON public.achievements
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "achievements_admin_write" ON public.achievements;
CREATE POLICY "achievements_admin_write" ON public.achievements
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));
