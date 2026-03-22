# webhook-payment — Edge Function

Recebe eventos de pagamento de plataformas externas e sincroniza planos no CalcMaster.

## Deploy

```bash
supabase functions deploy webhook-payment --no-verify-jwt
```

## Variáveis de ambiente necessárias

No Supabase Dashboard → Edge Functions → Secrets:

| Variável | Descrição |
|---|---|
| `SUPABASE_URL` | URL do projeto (automático) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (automático) |
| `WEBHOOK_SECRET` | Token secreto para validar requisições |

## URLs de webhook por plataforma

| Plataforma | URL |
|---|---|
| Cakto | `https://<project>.supabase.co/functions/v1/webhook-payment?provider=cakto` |
| Hotmart | `https://<project>.supabase.co/functions/v1/webhook-payment?provider=hotmart` |
| Kiwify | `https://<project>.supabase.co/functions/v1/webhook-payment?provider=kiwify` |
| Ticto | `https://<project>.supabase.co/functions/v1/webhook-payment?provider=ticto` |
| Stripe | `https://<project>.supabase.co/functions/v1/webhook-payment?provider=stripe` |

## Autenticação

Envie o secret em um desses headers:
- `Authorization: Bearer <WEBHOOK_SECRET>`
- `X-Webhook-Secret: <WEBHOOK_SECRET>`

## Mapeamento de plan_id → plano interno

| Se `plan_id` contém | Plano atribuído |
|---|---|
| `plus`, `lifetime`, `vitalicio` | `plus` |
| qualquer outro | `pro` |

## Fluxo

1. Recebe POST com payload da plataforma
2. Normaliza o evento (orderId, email, planId, status)
3. Upsert em `entitlements` (conflito por `provider + external_order_id`)
4. Busca usuário pelo email em `profiles`
5. Atualiza plano se necessário (sobe se ativo, desce se expirado/estornado)
6. Vincula `entitlement.user_id` se ainda não estava vinculado
7. Registra em `audit_logs`
