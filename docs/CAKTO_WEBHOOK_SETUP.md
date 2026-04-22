# Integração Cakto Webhook — CalcMaster

## Visão Geral

Fluxo: **Cakto (compra aprovada) → Supabase Edge Function → profiles atualizado → frontend libera módulos 6+**

A Edge Function `cakto-webhook` é hospedada no Supabase e é **independente do host do frontend**. Se o app migrar da Vercel para outro host, a URL do webhook não muda.

**URL em produção:**
```
https://ceczkiqbfclewzatqimv.supabase.co/functions/v1/cakto-webhook
```

---

## Deploy da Edge Function

### Deploy inicial (ou após qualquer alteração):
```bash
supabase functions deploy cakto-webhook
```

> ⚠️ O deploy do frontend na Vercel acontece via git push, mas a Edge Function exige deploy manual com o comando acima.

### Pré-requisito: Supabase CLI autenticado
```bash
supabase login
supabase link --project-ref ceczkiqbfclewzatqimv
```

---

## Variáveis de Ambiente da Edge Function

Edge Functions têm variáveis **próprias**, separadas das variáveis do frontend.

### Via CLI (recomendado):
```bash
supabase secrets set CAKTO_WEBHOOK_SECRET=c34337ce4a21548425d3a98ae1d05b2ee6220c83e61adee2c0d3e9ffea525590
supabase secrets set CAKTO_OFFER_MONTHLY_ID=encsrnp_814929
supabase secrets set CAKTO_OFFER_ANNUAL_ID=fpowadc
```

### Via Painel Supabase:
Dashboard → Project Settings → Edge Functions → Secrets → Add new secret

### Variáveis automáticas (não precisam ser configuradas):
- `SUPABASE_URL` — injetada automaticamente
- `SUPABASE_SERVICE_ROLE_KEY` — injetada automaticamente

---

## Migration do Banco

Rodar no Supabase SQL Editor ou via CLI:
```bash
supabase db push
```

A migração `008_cakto_integration.sql` adiciona:
- Colunas `subscription_status`, `subscription_plan`, `subscription_expires_at`, etc. na tabela `profiles`
- Tabela `webhook_events` para log de todos os eventos recebidos
- Trigger que mantém `profiles.plan` sincronizado (compatibilidade com sistema legado)
- Trigger que reprocessa compras pendentes ao novo usuário se cadastrar

---

## Configuração no Painel da Cakto

No painel da Cakto, ative exatamente estes eventos para o webhook:

| Evento no painel | Ação no sistema |
|---|---|
| ✅ **Compra aprovada** | Ativa assinatura (30d ou 365d) |
| ✅ **Reembolso** | Revoga acesso imediatamente |
| ✅ **Chargeback** | Revoga acesso imediatamente |
| ✅ **Assinatura cancelada** | Mantém acesso até vencimento, bloqueia renovação |
| ✅ **Assinatura renovada** | Estende prazo a partir da data atual de expiração |
| ⚠️ **Compra recusada** | Opcional — apenas loga, sem ação no sistema |

**Eventos que NÃO devem ser ativados** (não garantem pagamento):
- Boleto gerado, Pix gerado, PicPay gerado, Nubank gerado
- Abandono de Checkout
- Assinatura criada (dispara antes do pagamento)

**URL do webhook:**
```
https://ceczkiqbfclewzatqimv.supabase.co/functions/v1/cakto-webhook
```

**Chave secreta:**
```
c34337ce4a21548425d3a98ae1d05b2ee6220c83e61adee2c0d3e9ffea525590
```

---

## Testando Localmente

```bash
# Terminal 1 — inicia a Edge Function localmente
supabase functions serve cakto-webhook --env-file .env.local

# Terminal 2 — dispara evento de teste
curl -X POST http://localhost:54321/functions/v1/cakto-webhook \
  -H "Content-Type: application/json" \
  -d @supabase/functions/cakto-webhook/test-payloads/purchase_approved.json
```

### Payloads disponíveis:
- `purchase_approved.json` — ativa assinatura mensal
- `subscription_renewed.json` — renova assinatura
- `subscription_canceled.json` — cancela (mantém acesso até vencimento)
- `refund.json` — revoga acesso imediatamente
- `chargeback.json` — revoga acesso imediatamente

> ⚠️ Antes de testar localmente, adicione as variáveis de ambiente no `.env.local`:
> ```
> CAKTO_WEBHOOK_SECRET=c34337ce4a21548425d3a98ae1d05b2ee6220c83e61adee2c0d3e9ffea525590
> CAKTO_OFFER_MONTHLY_ID=encsrnp_814929
> CAKTO_OFFER_ANNUAL_ID=fpowadc
> ```

---

## Ajustando Nomes de Eventos

Se o primeiro evento de teste revelar que a Cakto envia nomes diferentes dos esperados, edite a constante `EVENT_NAMES` no início de `supabase/functions/cakto-webhook/index.ts`:

```typescript
const EVENT_NAMES = {
  PURCHASE_APPROVED:     'purchase_approved',     // ajustar se necessário
  PURCHASE_REFUSED:      'purchase_refused',
  REFUND:                'refund',
  CHARGEBACK:            'chargeback',
  SUBSCRIPTION_RENEWED:  'subscription_renewed',
  SUBSCRIPTION_CANCELED: 'subscription_canceled',
} as const
```

Após ajustar, faça redeploy:
```bash
supabase functions deploy cakto-webhook
```

---

## Adicionando Novos Produtos (ex: Mulher Soberana)

1. Adicione o produto em `PRODUCT_CONFIGS` no `index.ts`:
```typescript
const PRODUCT_CONFIGS = {
  'mulher-soberana-001': { name: 'Mulher Soberana' },
  default: { name: 'CalcMaster' },
}
```

2. Adicione as novas variáveis de ambiente:
```bash
supabase secrets set MS_OFFER_MONTHLY_ID=<offer_id>
supabase secrets set MS_OFFER_ANNUAL_ID=<offer_id>
```

3. Atualize `identifyPlan()` para incluir os novos offers.

4. Faça deploy: `supabase functions deploy cakto-webhook`

---

## Verificando Eventos no Banco

```sql
-- Últimos 20 eventos recebidos
SELECT event_type, customer_email, processed, processing_error, received_at
FROM webhook_events
ORDER BY received_at DESC
LIMIT 20;

-- Assinantes ativos
SELECT email, subscription_status, subscription_plan, subscription_expires_at
FROM profiles
WHERE subscription_status = 'active'
ORDER BY subscription_expires_at DESC;
```

---

## Troubleshooting

| Problema | Causa provável | Solução |
|---|---|---|
| Resposta 401 | Secret errado | Verificar `CAKTO_WEBHOOK_SECRET` nos secrets da Edge Function |
| `unknown_offer_id` no log | `offer.id` real diferente dos slugs | Verificar payload real e atualizar `CAKTO_OFFER_MONTHLY_ID` / `CAKTO_OFFER_ANNUAL_ID` |
| `user_not_found` no log | Usuário ainda não criou conta | Normal — será reprocessado ao cadastrar via trigger |
| Assinatura não libera no frontend | Usuário não recarregou após pagar | `useSubscription` faz refresh ao focar a aba — pedir para o usuário volcar ao app |
