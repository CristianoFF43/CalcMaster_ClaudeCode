-- ============================================================
-- CalcMaster - Migration 010: preserva regra anti-reembolso
-- Pagamento aprovado libera Pro imediatamente; Plus so apos 7 dias.
-- ============================================================

CREATE OR REPLACE FUNCTION public.sync_plan_from_subscription()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.subscription_status = 'active' AND NEW.subscription_expires_at > NOW() THEN
    -- Toda assinatura nova entra como Pro, inclusive anual.
    -- Se o usuario ja estava Plus, renovacoes/eventos repetidos nao devem regredir.
    IF OLD.plan = 'plus' THEN
      NEW.plan = 'plus';
    ELSE
      NEW.plan = 'pro';
    END IF;
  ELSIF NEW.subscription_status IN ('expired', 'cancelled', 'free') THEN
    -- Cancelamento mantem acesso ate vencimento; reembolso/chargeback expiram agora.
    IF NEW.plan NOT IN ('pro', 'plus') OR NEW.subscription_expires_at <= NOW() THEN
      NEW.plan = 'started';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.sync_plan_from_subscription()
IS 'Sincroniza profiles.plan sem liberar Plus antes do periodo anti-reembolso de 7 dias.';
