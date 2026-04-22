-- ============================================================
-- CalcMaster — Migração 008: Integração Cakto Webhook
-- Adiciona colunas de assinatura no profiles e tabela webhook_events
-- ============================================================

-- 1. Colunas de assinatura no profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'free'
    CHECK (subscription_status IN ('free', 'active', 'expired', 'cancelled')),
  ADD COLUMN IF NOT EXISTS subscription_plan TEXT
    CHECK (subscription_plan IN ('monthly', 'annual') OR subscription_plan IS NULL),
  ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS subscription_started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cakto_customer_id TEXT,
  ADD COLUMN IF NOT EXISTS cakto_subscription_id TEXT,
  ADD COLUMN IF NOT EXISTS cakto_last_offer_id TEXT;

CREATE INDEX IF NOT EXISTS idx_profiles_subscription_status
  ON public.profiles(subscription_status);

-- 2. Tabela de log de eventos webhook
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type       TEXT NOT NULL,
  transaction_id   TEXT,
  payload          JSONB NOT NULL,
  customer_email   TEXT,
  offer_id         TEXT,
  processed        BOOLEAN DEFAULT false,
  processing_error TEXT,
  received_at      TIMESTAMPTZ DEFAULT NOW(),
  processed_at     TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_webhook_events_email       ON public.webhook_events(customer_email);
CREATE INDEX IF NOT EXISTS idx_webhook_events_received    ON public.webhook_events(received_at DESC);
CREATE INDEX IF NOT EXISTS idx_webhook_events_transaction ON public.webhook_events(transaction_id);

ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

-- Service role bypassa RLS automaticamente — leitura apenas para admins
DROP POLICY IF EXISTS "webhook_events_admin_select" ON public.webhook_events;
CREATE POLICY "webhook_events_admin_select" ON public.webhook_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- 3. Trigger: mantém profiles.plan sincronizado com subscription_status
--    para compatibilidade com o AuthContext legado (plan: started/pro/plus)
CREATE OR REPLACE FUNCTION public.sync_plan_from_subscription()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.subscription_status = 'active' AND NEW.subscription_expires_at > NOW() THEN
    -- Mapeia para 'pro' (mensal) ou 'plus' (anual)
    IF NEW.subscription_plan = 'annual' THEN
      NEW.plan = 'plus';
    ELSE
      NEW.plan = 'pro';
    END IF;
  ELSIF NEW.subscription_status IN ('expired', 'cancelled', 'free') THEN
    -- Só rebaixa se não houver entitlement ativo separado
    -- (webhook-payment genérico pode ter promovido via entitlements)
    IF NEW.plan NOT IN ('pro', 'plus') OR NEW.subscription_expires_at <= NOW() THEN
      NEW.plan = 'started';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_plan_from_subscription ON public.profiles;
CREATE TRIGGER trg_sync_plan_from_subscription
  BEFORE UPDATE OF subscription_status, subscription_expires_at ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_plan_from_subscription();

-- 4. Trigger de vinculação: quando novo usuário faz cadastro, reprocessa
--    webhook_events pendentes do mesmo email (compra feita antes do cadastro)
CREATE OR REPLACE FUNCTION public.link_pending_webhook_events()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  pending_event public.webhook_events%ROWTYPE;
  payload_data  JSONB;
  offer_id_val  TEXT;
  plan_val      TEXT;
  days_val      INT;
  expires_val   TIMESTAMPTZ;
BEGIN
  -- Busca o evento mais recente de purchase_approved não processado para esse email
  SELECT * INTO pending_event
  FROM public.webhook_events
  WHERE customer_email = LOWER(NEW.email)
    AND event_type = 'purchase_approved'
    AND processing_error = 'user_not_found'
    AND processed = false
  ORDER BY received_at DESC
  LIMIT 1;

  IF pending_event.id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Extrai offer_id do payload armazenado
  offer_id_val := pending_event.offer_id;
  payload_data := pending_event.payload;

  -- Determina plano baseado no offer_id (mesmas env vars lidas na Edge Function)
  -- Como triggers não têm acesso a env vars, usamos o offer_id que foi salvo
  -- A Edge Function sempre salva offer_id no registro — usamos isso para determinar o plano
  -- Convenção: offer_id salvo como 'monthly' ou 'annual' após resolução na Edge Function
  IF offer_id_val = 'annual' THEN
    plan_val  := 'annual';
    days_val  := 365;
  ELSE
    plan_val  := 'monthly';
    days_val  := 30;
  END IF;

  expires_val := NOW() + (days_val || ' days')::INTERVAL;

  -- Atualiza o profile recém-criado
  UPDATE public.profiles SET
    subscription_status    = 'active',
    subscription_plan      = plan_val,
    subscription_expires_at = expires_val,
    subscription_started_at = pending_event.received_at,
    cakto_last_offer_id    = offer_id_val
  WHERE id = NEW.id;

  -- Marca evento como processado
  UPDATE public.webhook_events SET
    processed    = true,
    processed_at = NOW(),
    processing_error = NULL
  WHERE customer_email = LOWER(NEW.email)
    AND event_type = 'purchase_approved'
    AND processing_error = 'user_not_found'
    AND processed = false;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_link_pending_webhook_events ON public.profiles;
CREATE TRIGGER trg_link_pending_webhook_events
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.link_pending_webhook_events();

COMMENT ON TABLE public.webhook_events IS 'Log de todos os eventos recebidos da Cakto via cakto-webhook Edge Function';
COMMENT ON COLUMN public.profiles.subscription_status IS 'Status da assinatura Cakto: free | active | expired | cancelled';
COMMENT ON COLUMN public.profiles.subscription_plan   IS 'Plano contratado: monthly (30d) | annual (365d)';
