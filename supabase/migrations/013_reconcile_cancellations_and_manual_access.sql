-- ============================================================
-- CalcMaster - Migration 013: reconcilia cancelamentos e acesso manual
-- ============================================================

-- Perfis com assinatura vencida/cancelada nao devem permanecer Pro/Plus
-- para sempre quando nao ha mais acesso manual ativo.
UPDATE public.profiles p
SET plan = 'started'
WHERE p.plan IN ('pro', 'plus')
  AND p.subscription_status IN ('expired', 'cancelled', 'free')
  AND COALESCE(p.subscription_expires_at, NOW()) <= NOW()
  AND NOT EXISTS (
    SELECT 1
    FROM public.entitlements e
    WHERE (e.user_id = p.id OR LOWER(e.email) = LOWER(p.email))
      AND e.provider = 'manual'
      AND e.status = 'active'
      AND (e.ends_at IS NULL OR e.ends_at > NOW())
  );

-- Entitlement ativo so pode liberar acesso enquanto nao tiver expirado.
DROP POLICY IF EXISTS "modules_select_published" ON public.modules;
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

DROP POLICY IF EXISTS "lessons_select_if_module_accessible" ON public.lessons;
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

DROP POLICY IF EXISTS "exercises_select_if_lesson_accessible" ON public.exercises;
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
