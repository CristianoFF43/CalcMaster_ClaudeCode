-- ============================================================
-- CalcMaster — Migração 004: Suporte a Webhooks de Pagamento
-- ============================================================

-- 1. Garante constraint única para upsert de entitlements
ALTER TABLE public.entitlements
  DROP CONSTRAINT IF EXISTS entitlements_provider_order_unique;

ALTER TABLE public.entitlements
  ADD CONSTRAINT entitlements_provider_order_unique
  UNIQUE (provider, external_order_id);

-- 2. Índice por email para lookups rápidos de entitlements
CREATE INDEX IF NOT EXISTS idx_entitlements_email
  ON public.entitlements (email);

-- 3. Índice por user_id
CREATE INDEX IF NOT EXISTS idx_entitlements_user_id
  ON public.entitlements (user_id)
  WHERE user_id IS NOT NULL;

-- 4. Coluna updated_at em entitlements (se não existir)
ALTER TABLE public.entitlements
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- 5. Permissão para a Edge Function usar service_role
-- (automaticamente concedida ao usar SUPABASE_SERVICE_ROLE_KEY)

-- 6. RLS: apenas admins e service_role podem INSERT/UPDATE entitlements via API
-- SELECT: usuário pode ver seus próprios entitlements
ALTER TABLE public.entitlements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "entitlements_select_own"  ON public.entitlements;
DROP POLICY IF EXISTS "entitlements_service_all" ON public.entitlements;

CREATE POLICY "entitlements_select_own" ON public.entitlements
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Service role bypassa RLS automaticamente — não precisa de policy extra

-- 7. Audit log: garante que a coluna actor_id aceita NULL (para webhooks sem usuário logado)
ALTER TABLE public.audit_logs
  ALTER COLUMN actor_id DROP NOT NULL;

COMMENT ON TABLE public.entitlements IS 'Compras externas (Cakto, Hotmart, Kiwify, Ticto, Stripe) — sincronizadas via webhook';
