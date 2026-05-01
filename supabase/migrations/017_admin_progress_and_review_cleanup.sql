-- ============================================================
-- CalcMaster — Migração 017
-- Corrige visibilidade de progresso de usuários no admin e
-- limpa registros órfãos de spaced_repetition que geravam
-- alertas de revisão fantasmas.
-- ============================================================

-- ─────────────────────────────────────────
-- 1. POLICIES DE ADMIN
-- Sem isso, o modal "Progresso" do admin retorna vazio
-- (RLS de user_progress / spaced_repetition / xp_transactions
-- só permite o próprio usuário).
-- ─────────────────────────────────────────

DROP POLICY IF EXISTS "user_progress_select_admin" ON public.user_progress;
CREATE POLICY "user_progress_select_admin" ON public.user_progress
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "spaced_repetition_select_admin" ON public.spaced_repetition;
CREATE POLICY "spaced_repetition_select_admin" ON public.spaced_repetition
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "xp_transactions_select_admin" ON public.xp_transactions;
CREATE POLICY "xp_transactions_select_admin" ON public.xp_transactions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- ─────────────────────────────────────────
-- 2. LIMPEZA DE SPACED_REPETITION ÓRFÃO
-- Remove registros cujo módulo não existe mais, não está
-- publicado ou não tem técnica definida — esses geram o
-- alerta de revisão que não consegue carregar exercício.
-- ─────────────────────────────────────────

DELETE FROM public.spaced_repetition sr
WHERE NOT EXISTS (
  SELECT 1 FROM public.modules m
  WHERE m.id = sr.module_id
    AND m.is_published = true
    AND m.technique IS NOT NULL
);
