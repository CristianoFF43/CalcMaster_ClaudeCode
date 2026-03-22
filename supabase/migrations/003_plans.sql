-- ============================================================
-- CalcMaster — Migração 003: Sistema de 3 Planos
-- started (grátis) | pro (mensal) | plus (vitalício)
-- ============================================================

-- 1. Adiciona coluna pro_started_at para rastrear início do plano Pro
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS pro_started_at timestamptz DEFAULT NULL;

-- 2. Recria a coluna plan usando TEXT com CHECK constraint
--    (evita ALTER TYPE em enum que pode travar em produção)

-- Passo a: renomeia coluna antiga
ALTER TABLE public.profiles RENAME COLUMN plan TO plan_old;

-- Passo b: cria nova coluna com constraint
ALTER TABLE public.profiles
  ADD COLUMN plan TEXT NOT NULL DEFAULT 'started'
  CHECK (plan IN ('started', 'pro', 'plus'));

-- Passo c: migra dados existentes
UPDATE public.profiles SET plan =
  CASE plan_old
    WHEN 'premium' THEN 'plus'
    WHEN 'free'    THEN 'started'
    ELSE 'started'
  END;

-- Passo d: remove coluna antiga
ALTER TABLE public.profiles DROP COLUMN plan_old;

-- 3. Trigger: quando plano muda para 'pro', registra pro_started_at
CREATE OR REPLACE FUNCTION public.set_pro_started_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.plan = 'pro' AND (OLD.plan IS DISTINCT FROM 'pro') THEN
    NEW.pro_started_at = NOW();
  END IF;
  -- Se migrou para plus via trigger ou manual, limpa pro_started_at
  IF NEW.plan = 'plus' AND NEW.pro_started_at IS NOT NULL THEN
    -- mantém o registro histórico, não limpa
    NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_pro_started_at ON public.profiles;
CREATE TRIGGER trg_pro_started_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_pro_started_at();

-- 4. Atualiza RLS: usuário pode ler seu próprio pro_started_at (já coberto pela policy existente de profiles)
-- Nenhuma mudança necessária se a policy já usa "id = auth.uid()"

-- 5. Atualiza entitlements: mapeamento de plan_id para novos planos
-- (opcional — depende do seu provedor de pagamento)
-- Exemplo: plan_id 'calcmaster_pro' → plan 'pro', 'calcmaster_plus' → plan 'plus'

COMMENT ON COLUMN public.profiles.plan IS 'Plano do usuário: started (grátis) | pro (mensal, 30 dias) | plus (vitalício)';
COMMENT ON COLUMN public.profiles.pro_started_at IS 'Data de início do plano Pro — usado para auto-migração para Plus após 7 dias';
