-- ============================================================
-- CalcMaster - Migration 012: permite exclusao real de usuarios auth
-- ============================================================

-- Entitlements podem permanecer como historico financeiro externo mesmo apos
-- exclusao do auth user. O vinculo user_id precisa virar NULL para nao bloquear
-- auth.admin.deleteUser().
ALTER TABLE public.entitlements
  DROP CONSTRAINT IF EXISTS entitlements_user_id_fkey;

ALTER TABLE public.entitlements
  ADD CONSTRAINT entitlements_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

-- Logs de auditoria tambem devem sobreviver sem impedir exclusao do usuario.
ALTER TABLE public.audit_logs
  DROP CONSTRAINT IF EXISTS audit_logs_actor_id_fkey;

ALTER TABLE public.audit_logs
  ADD CONSTRAINT audit_logs_actor_id_fkey
  FOREIGN KEY (actor_id) REFERENCES auth.users(id) ON DELETE SET NULL;
