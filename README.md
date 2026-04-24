# CalcMaster App

Aplicacao web de aprendizado de calculo mental construida com React + Vite + TypeScript, com autenticacao, dados e Edge Functions no Supabase.

## Stack

- Frontend: React 19, Vite 8, TypeScript
- Backend/Data: Supabase (Auth, Postgres, RLS, Edge Functions)
- Deploy frontend: Vercel

## Requisitos

- Node.js 20+
- npm 10+
- Supabase CLI para migrations, seeds e deploy de Edge Functions

## Setup Local

1. Instale dependencias:

```bash
npm install
```

2. Configure variaveis de ambiente:

```bash
cp .env.example .env.local
```

Preencha no `.env.local`:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_CHECKOUT_URL_MONTHLY`
- `VITE_CHECKOUT_URL_ANNUAL`

3. Rode em desenvolvimento:

```bash
npm run dev
```

## Scripts

- `npm run dev`: servidor local Vite
- `npm run build`: build de producao
- `npm run preview`: preview local do build
- `npm run lint`: lint do projeto

## Autenticacao

O cadastro inicial gratuito pode usar Magic Link e tambem e-mail/senha. O Magic Link continua sendo a entrada rapida para a fase gratuita; a senha existe para acesso individual recorrente em um app pago.

## Planos e Acesso

- `started`: plano gratuito, com acesso ate o modulo 5 da Fase 1.
- `pro`: liberado imediatamente apos pagamento aprovado, mensal ou anual.
- `plus`: liberado automaticamente apos 7 dias de assinatura ativa, preservando a janela anti-reembolso.

## Supabase

### Migrations e Seeds

As migrations SQL ficam em `supabase/migrations`.

```bash
supabase db push
```

No reset local, os seeds configurados em `supabase/config.toml` sao:

- `supabase/seed/curriculum.sql`
- `supabase/seed/achievements.sql`

### Email Templates

- `supabase/email-templates/magic-link.html`
- `supabase/email-templates/password-reset.html`
- `supabase/email-templates/subscription-activated.html`

### Edge Function Cakto

Funcao principal: `supabase/functions/cakto-webhook`

URL em producao:

```text
https://ceczkiqbfclewzatqimv.supabase.co/functions/v1/cakto-webhook
```

Deploy:

```bash
supabase functions deploy cakto-webhook
```

Secrets esperados no Supabase:

- `SUPABASE_SERVICE_ROLE_KEY`
- `CAKTO_WEBHOOK_SECRET`
- `CAKTO_OFFER_MONTHLY_ID`
- `CAKTO_OFFER_ANNUAL_ID`
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`
- `APP_URL`

`supabase/functions/webhook-payment` existe apenas como compatibilidade generica para provedores antigos. Para a Cakto, configure o painel para chamar `cakto-webhook`.

## Deploy Frontend

Configuracao SPA (rewrite para `index.html`) em `vercel.json`.

## Seguranca

- Nao versione arquivos com chaves/tokens.
- Nao exponha `SUPABASE_SERVICE_ROLE_KEY` no frontend.
- Guarde segredos apenas em Secret Managers (Supabase/Vercel).
