-- ============================================================
-- CalcMaster — Migração 006: RPC is_admin
-- Cria a função usada no AuthContext para checagem rápida de admin
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_admin(uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (uid = auth.uid() OR auth.role() = 'service_role')
    AND EXISTS (
      SELECT 1
      FROM public.user_roles ur
      WHERE ur.user_id = uid
        AND ur.role = 'admin'
    ),
    false
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO service_role;

COMMENT ON FUNCTION public.is_admin(uuid) IS
  'Retorna true se o usuário informado for admin. Usuário autenticado só consulta o próprio uid.';
