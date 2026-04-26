-- ============================================================
-- CalcMaster - Migracao 014: restaura gestao de administradores
-- ============================================================

CREATE OR REPLACE FUNCTION public.enforce_admin_role_limit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  current_admins integer;
BEGIN
  IF NEW.role <> 'admin' THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO current_admins
  FROM public.user_roles
  WHERE role = 'admin';

  IF current_admins >= 6 THEN
    RAISE EXCEPTION 'Limite maximo de 6 administradores atingido.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_admin_role_limit ON public.user_roles;

CREATE TRIGGER trg_enforce_admin_role_limit
  BEFORE INSERT ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_admin_role_limit();

INSERT INTO public.user_roles (user_id, role)
SELECT p.id, 'admin'
FROM public.profiles p
WHERE lower(p.email) = 'sabedoriakuantica@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = p.id
      AND ur.role = 'admin'
  )
  AND (
    SELECT COUNT(*)
    FROM public.user_roles ur
    WHERE ur.role = 'admin'
  ) < 6;
