-- ============================================================
-- CalcMaster — Migração 015: Corrige user_progress e admin profiles
-- ============================================================

-- ─────────────────────────────────────────
-- 1. CORRIGE user_progress.lesson_id
-- O schema original definiu lesson_id como UUID FK para lessons,
-- mas a aplicação usa identificadores texto ("x11_lesson_0").
-- Isso causava falha silenciosa em todo INSERT/UPDATE de progresso.
-- ─────────────────────────────────────────

-- 1a. Remove unique constraint antiga (user_id, lesson_id)
ALTER TABLE public.user_progress
  DROP CONSTRAINT IF EXISTS user_progress_user_id_lesson_id_key;

-- 1b. Remove FK de lesson_id → lessons(id)
ALTER TABLE public.user_progress
  DROP CONSTRAINT IF EXISTS user_progress_lesson_id_fkey;

-- 1c. Muda tipo da coluna de UUID para TEXT
ALTER TABLE public.user_progress
  ALTER COLUMN lesson_id TYPE TEXT USING lesson_id::TEXT;

-- 1d. Remove linhas duplicadas por (user_id, module_id), mantendo a mais recente
DELETE FROM public.user_progress
WHERE id NOT IN (
  SELECT DISTINCT ON (user_id, module_id) id
  FROM public.user_progress
  ORDER BY user_id, module_id, last_session_at DESC NULLS LAST, id DESC
);

-- 1e. Adiciona unique correto: um registro por usuário × módulo
ALTER TABLE public.user_progress
  ADD CONSTRAINT user_progress_user_id_module_id_key UNIQUE (user_id, module_id);

-- ─────────────────────────────────────────
-- 2. ADICIONA policy de admin para profiles
-- Sem isso, o painel admin só via o próprio perfil ao listar usuários.
-- ─────────────────────────────────────────

DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;

CREATE POLICY "profiles_select_admin" ON public.profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- ─────────────────────────────────────────
-- 3. ADICIONA policy de admin para user_achievements
-- Permite que o admin veja conquistas de qualquer usuário no modal de progresso
-- ─────────────────────────────────────────

DROP POLICY IF EXISTS "user_achievements_select_admin" ON public.user_achievements;

CREATE POLICY "user_achievements_select_admin" ON public.user_achievements
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );
