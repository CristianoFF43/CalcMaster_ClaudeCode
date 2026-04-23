# CalcMaster App

Aplicação web de aprendizado de cálculo mental construída com React + Vite + TypeScript, com autenticação e dados no Supabase.

## Stack

- Frontend: React 19, Vite 8, TypeScript
- Backend/Data: Supabase (Auth, Postgres, RLS, Edge Functions)
- Deploy frontend: Vercel

## Requisitos

- Node.js 20+
- npm 10+
- Supabase CLI (somente para rodar migrations/deploy de functions)

## Setup local

1. Instale dependências:

```bash
npm install
```

2. Configure variáveis de ambiente:

```bash
cp .env.example .env.local
```

Preencha no `.env.local`:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

3. Rode em desenvolvimento:

```bash
npm run dev
```

## Scripts

- `npm run dev`: servidor local Vite
- `npm run build`: build de produção
- `npm run preview`: preview local do build
- `npm run lint`: lint do projeto

## Supabase

### Migrations

As migrations SQL ficam em `supabase/migrations`.

Para aplicar:

```bash
supabase db push
```

### Email templates

- `supabase/email-templates/magic-link.html`
- `supabase/email-templates/password-reset.html`

### Edge Function de pagamento

Função: `supabase/functions/webhook-payment`

Deploy:

```bash
supabase functions deploy webhook-payment --no-verify-jwt
```

Secrets esperados no Supabase:
- `SUPABASE_SERVICE_ROLE_KEY`
- `WEBHOOK_SECRET`
- `RESEND_API_KEY` (envio de e-mails transacionais)
- `RESEND_FROM_EMAIL` (ex.: `CalcMaster <noreply@seu-dominio.com>`)
- `APP_URL` (ex.: `https://app.calcmaster.com`)

## Deploy frontend

Configuração SPA (rewrite para `index.html`) em `vercel.json`.

## Segurança

- Não versione arquivos com chaves/tokens.
- Não exponha `SUPABASE_SERVICE_ROLE_KEY` no frontend.
- Guarde segredos apenas em Secret Managers (Supabase/Vercel).
