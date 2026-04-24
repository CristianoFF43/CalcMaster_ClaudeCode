-- ============================================================
-- CalcMaster - Migration 011: corrige contagem de pagantes e grace period
-- ============================================================

-- O Admin ja trabalha com concessao manual; a constraint antiga ainda bloqueava.
ALTER TABLE public.entitlements
  DROP CONSTRAINT IF EXISTS entitlements_provider_check;

ALTER TABLE public.entitlements
  ADD CONSTRAINT entitlements_provider_check
  CHECK (provider IN ('cakto','hotmart','kiwify','ticto','stripe','manual'));

-- Fonte canonica: assinatura ativa vira Pro imediatamente; Plus so apos 7 dias.
CREATE OR REPLACE FUNCTION public.sync_plan_from_subscription()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.subscription_status = 'active' AND NEW.subscription_expires_at > NOW() THEN
    IF NEW.subscription_started_at IS NOT NULL
       AND NEW.subscription_started_at <= NOW() - INTERVAL '7 days' THEN
      NEW.plan = 'plus';
    ELSE
      NEW.plan = 'pro';
    END IF;
  ELSIF NEW.subscription_status IN ('expired', 'cancelled', 'free') THEN
    IF NEW.plan NOT IN ('pro', 'plus') OR NEW.subscription_expires_at <= NOW() THEN
      NEW.plan = 'started';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Evita que um webhook pendente com offer_id desconhecido libere acesso por engano.
CREATE OR REPLACE FUNCTION public.link_pending_webhook_events()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  pending_event public.webhook_events%ROWTYPE;
  offer_id_val  TEXT;
  plan_val      TEXT;
  days_val      INT;
  expires_val   TIMESTAMPTZ;
BEGIN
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

  offer_id_val := pending_event.offer_id;

  IF offer_id_val NOT IN ('monthly', 'annual') THEN
    RETURN NEW;
  END IF;

  IF offer_id_val = 'annual' THEN
    plan_val := 'annual';
    days_val := 365;
  ELSE
    plan_val := 'monthly';
    days_val := 30;
  END IF;

  expires_val := NOW() + (days_val || ' days')::INTERVAL;

  UPDATE public.profiles SET
    subscription_status     = 'active',
    subscription_plan       = plan_val,
    subscription_expires_at = expires_val,
    subscription_started_at = pending_event.received_at,
    cakto_last_offer_id     = offer_id_val,
    plan                    = 'pro'
  WHERE id = NEW.id;

  UPDATE public.webhook_events SET
    processed        = true,
    processed_at     = NOW(),
    processing_error = NULL
  WHERE id = pending_event.id;

  RETURN NEW;
END;
$$;

-- Repara dados ativos criados antes da regra final dos 7 dias.
UPDATE public.profiles
SET plan = CASE
  WHEN subscription_started_at IS NOT NULL
   AND subscription_started_at <= NOW() - INTERVAL '7 days'
    THEN 'plus'
  ELSE 'pro'
END
WHERE subscription_status = 'active'
  AND subscription_expires_at > NOW()
  AND plan IS DISTINCT FROM CASE
    WHEN subscription_started_at IS NOT NULL
     AND subscription_started_at <= NOW() - INTERVAL '7 days'
      THEN 'plus'
    ELSE 'pro'
  END;

-- Webhooks antigos chegaram a atualizar profiles e falhar antes de marcar processed.
UPDATE public.webhook_events we
SET processed = true,
    processed_at = COALESCE(we.processed_at, NOW())
FROM public.profiles p
WHERE we.event_type IN ('purchase_approved', 'subscription_renewed')
  AND we.processed = false
  AND we.processing_error IS NULL
  AND LOWER(we.customer_email) = LOWER(p.email)
  AND p.subscription_status = 'active'
  AND p.subscription_expires_at > we.received_at;

COMMENT ON FUNCTION public.sync_plan_from_subscription()
IS 'Assinatura ativa libera Pro imediatamente; Plus somente apos 7 dias de subscription_started_at.';
