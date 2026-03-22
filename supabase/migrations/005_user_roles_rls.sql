-- ============================================================
-- CalcMaster — Migração 005: RLS para user_roles
-- Garante que o usuário consiga ler sua própria role
-- (sem isso, fetchProfile retorna null silenciosamente e isAdmin fica false)
-- ============================================================

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Remove policies antigas conflitantes (se existirem)
DROP POLICY IF EXISTS "user_roles_select_own"  ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_select_admin" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles_all"          ON public.user_roles;

-- 1. Usuário pode ver sua própria role
CREATE POLICY "user_roles_select_own"
  ON public.user_roles
  FOR SELECT
  USING (user_id = auth.uid());

-- 2. Admin pode ver todas as roles
CREATE POLICY "user_roles_select_admin"
  ON public.user_roles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- 3. Apenas service_role (admin via dashboard/Edge Function) pode INSERT/UPDATE/DELETE
-- (sem policy de escrita = nenhum cliente pode alterar roles diretamente)

COMMENT ON TABLE public.user_roles IS 'Roles de usuários — RLS: cada usuário lê apenas sua própria role';
