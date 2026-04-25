// ============================================================
// CalcMaster — Edge Function: cakto-webhook
// Recebe eventos de pagamento da Cakto e atualiza assinaturas
//
// URL: POST https://ceczkiqbfclewzatqimv.supabase.co/functions/v1/cakto-webhook
// Auth: campo "secret" no corpo JSON
// ============================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') ?? ''
const RESEND_FROM_EMAIL = Deno.env.get('RESEND_FROM_EMAIL') ?? ''
const APP_URL = Deno.env.get('APP_URL') ?? 'https://calcmaster.com'

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

// ─── Nomes dos eventos conforme a Cakto envia no campo "event".
// Se o primeiro evento de teste revelar nomes diferentes, ajustar aqui.
const EVENT_NAMES = {
  PURCHASE_APPROVED:     'purchase_approved',     // Painel: "Compra aprovada"
  PURCHASE_REFUSED:      'purchase_refused',       // Painel: "Compra recusada"
  REFUND:                'refund',                 // Painel: "Reembolso"
  CHARGEBACK:            'chargeback',             // Painel: "Chargeback"
  SUBSCRIPTION_RENEWED:  'subscription_renewed',   // Painel: "Assinatura renovada"
  SUBSCRIPTION_RENEWAL_REFUSED: 'subscription_renewal_refused', // Painel: "Renovacao de assinatura recusada"
  SUBSCRIPTION_CANCELED: 'subscription_canceled',  // Painel: "Assinatura cancelada"
} as const

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {}
}

function firstNonEmpty(...values: unknown[]): string {
  for (const value of values) {
    const text = String(value ?? '').trim()
    if (text) return text
  }
  return ''
}

function getString(root: Record<string, unknown>, path: string): string {
  let current: unknown = root
  for (const key of path.split('.')) {
    current = asRecord(current)[key]
  }
  return String(current ?? '').trim()
}

function normalizeEvent(rawEvent: string, data: Record<string, unknown>): string {
  const rawStatus = firstNonEmpty(
    rawEvent,
    data.status,
    data.payment_status,
    data.subscription_status,
  )
  const normalized = rawStatus
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[\s.-]+/g, '_')

  if (normalized.includes('renewal_refused')) return EVENT_NAMES.SUBSCRIPTION_RENEWAL_REFUSED
  if (normalized.includes('renovacao_de_assinatura_recusada')) return EVENT_NAMES.SUBSCRIPTION_RENEWAL_REFUSED
  if (normalized.includes('assinatura_renovada_recusada')) return EVENT_NAMES.SUBSCRIPTION_RENEWAL_REFUSED
  if (normalized.includes('recurring_payment_refused')) return EVENT_NAMES.SUBSCRIPTION_RENEWAL_REFUSED
  if (normalized.includes('renew')) return EVENT_NAMES.SUBSCRIPTION_RENEWED
  if (normalized.includes('renov')) return EVENT_NAMES.SUBSCRIPTION_RENEWED
  if (normalized.includes('subscription_created')) return EVENT_NAMES.PURCHASE_APPROVED
  if (normalized.includes('assinatura_criada')) return EVENT_NAMES.PURCHASE_APPROVED
  if (normalized.includes('cancel')) return EVENT_NAMES.SUBSCRIPTION_CANCELED
  if (normalized.includes('refund')) return EVENT_NAMES.REFUND
  if (normalized.includes('reembolso')) return EVENT_NAMES.REFUND
  if (normalized.includes('chargeback')) return EVENT_NAMES.CHARGEBACK
  if (normalized.includes('refus')) return EVENT_NAMES.PURCHASE_REFUSED
  if (normalized.includes('recus')) return EVENT_NAMES.PURCHASE_REFUSED
  if (normalized.includes('approved')) return EVENT_NAMES.PURCHASE_APPROVED
  if (normalized.includes('aprov')) return EVENT_NAMES.PURCHASE_APPROVED
  if (normalized.includes('paid') || normalized.includes('pago') || normalized.includes('completed')) {
    return EVENT_NAMES.PURCHASE_APPROVED
  }

  return rawEvent
}

function isUUID(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

// ─── Mapeamento de produtos — preparado para múltiplos produtos futuros
// Adicionar novos produtos aqui (ex: Mulher Soberana) sem tocar na lógica principal
const PRODUCT_CONFIGS: Record<string, { name: string }> = {
  // CalcMaster — único produto ativo por ora
  // O product.id real virá nos payloads de teste
  default: { name: 'CalcMaster' },
}

function planLabel(plan: 'monthly' | 'annual'): string {
  return plan === 'annual' ? 'Anual' : 'Mensal'
}

function parseSecretCandidates(value: string | undefined): string[] {
  return String(value ?? '')
    .split(',')
    .map(v => v.trim())
    .filter(Boolean)
}

function extractIncomingSecret(req: Request, body: Record<string, unknown>): string {
  const urlSecret = new URL(req.url).searchParams.get('secret')?.trim() ?? ''
  if (urlSecret) return urlSecret

  const bodySecret = firstNonEmpty(
    body.secret,
    getString(body, 'fields.secret'),
    getString(body, 'data.fields.secret'),
    getString(body, 'webhook.secret'),
  )
  if (bodySecret) return bodySecret

  const xWebhook = req.headers.get('x-webhook-secret')?.trim() ?? ''
  if (xWebhook) return xWebhook

  const auth = req.headers.get('authorization') ?? req.headers.get('Authorization') ?? ''
  const bearer = auth.replace(/^Bearer\s+/i, '').trim()
  return bearer
}

function isSecretValid(incomingSecret: string, configuredValue: string | undefined): boolean {
  const received = String(incomingSecret ?? '').trim()
  if (!received) return false
  const allowed = parseSecretCandidates(configuredValue)
  if (!allowed.length) return false
  return allowed.includes(received)
}

function offerIdTokens(rawOfferId: string): string[] {
  const clean = String(rawOfferId ?? '').trim()
  if (!clean) return []
  const noUrlTail = clean.split('?')[0].split('#')[0]
  const pathParts = noUrlTail.split('/').filter(Boolean)
  const pathTail = pathParts.length > 0 ? pathParts[pathParts.length - 1] : noUrlTail
  return Array.from(new Set([
    clean,
    noUrlTail,
    pathTail,
    ...pathTail.split('_'),
    ...pathTail.split('-'),
  ].map(v => v.trim().toLowerCase()).filter(Boolean)))
}

function parseOfferCandidates(value: string | undefined): string[] {
  return String(value ?? '')
    .split(',')
    .map(v => v.trim())
    .filter(Boolean)
}

function offerMatches(receivedOfferId: string, configuredValue: string | undefined): boolean {
  const received = String(receivedOfferId ?? '').trim()
  if (!received) return false

  const receivedTokens = offerIdTokens(received)
  const candidates = parseOfferCandidates(configuredValue)
  if (!candidates.length) return false

  return candidates.some(candidate => {
    const candidateTokens = offerIdTokens(candidate)
    return candidateTokens.some(token => receivedTokens.includes(token))
  })
}

function formatDateBR(iso: string): string {
  const d = new Date(iso)
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  return `${day}/${month}/${year}`
}

function buildSubscriptionActivatedEmailHTML(params: {
  customerName: string
  plan: 'monthly' | 'annual'
  expiresAtISO: string
  productName: string
}) {
  const { customerName, plan, expiresAtISO, productName } = params
  const planName = planLabel(plan)
  const expiresAt = formatDateBR(expiresAtISO)
  const priceText = plan === 'annual' ? 'R$ 97,90/ano' : 'R$ 19,90/mes'
  const headline = plan === 'annual'
    ? 'Assinatura anual ativada com sucesso!'
    : 'Assinatura mensal ativada com sucesso!'
  const benefit = plan === 'annual'
    ? 'Voce garantiu o melhor custo-beneficio para acelerar sua evolucao.'
    : 'Seu acesso premium ja esta liberado para voce continuar evoluindo.'

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>CalcMaster - Assinatura ativada</title>
</head>
<body style="margin:0;padding:0;background:#0A0A0F;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0A0A0F;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="580" cellpadding="0" cellspacing="0" style="max-width:580px;width:100%;">
          <tr>
            <td align="center" style="padding-bottom:28px;">
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background:linear-gradient(135deg,#7C3AED,#6D28D9);border-radius:16px;padding:14px 28px;">
                    <span style="font-size:22px;font-weight:800;color:#ffffff;letter-spacing:1px;">CalcMaster</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background:#12121A;border:1px solid rgba(124,58,237,0.3);border-radius:20px;padding:44px 40px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding-bottom:8px;">
                    <div style="font-size:48px;line-height:1;">🎉</div>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-bottom:6px;">
                    <span style="font-size:26px;font-weight:800;color:#F8F8FF;letter-spacing:-0.5px;">${headline}</span>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-bottom:28px;">
                    <span style="font-size:15px;color:#9CA3AF;line-height:1.6;">
                      Ola, <strong style="color:#F8F8FF;">${customerName}</strong>.<br/>
                      Seu pagamento foi aprovado e seu acesso premium no <strong style="color:#F8F8FF;">${productName}</strong> esta ativo.<br/>
                      ${benefit}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td style="padding-bottom:24px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="49%" style="padding:12px;background:rgba(124,58,237,0.1);border:1px solid rgba(124,58,237,0.25);border-radius:12px;">
                          <div style="font-size:11px;color:#A78BFA;text-transform:uppercase;letter-spacing:.5px;">Plano</div>
                          <div style="font-size:17px;color:#F8F8FF;font-weight:700;margin-top:4px;">${planName}</div>
                          <div style="font-size:12px;color:#9CA3AF;margin-top:2px;">${priceText}</div>
                        </td>
                        <td width="2%"></td>
                        <td width="49%" style="padding:12px;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.25);border-radius:12px;">
                          <div style="font-size:11px;color:#10B981;text-transform:uppercase;letter-spacing:.5px;">Validade atual</div>
                          <div style="font-size:17px;color:#F8F8FF;font-weight:700;margin-top:4px;">${expiresAt}</div>
                          <div style="font-size:12px;color:#9CA3AF;margin-top:2px;">Assinatura ativa</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-bottom:24px;">
                    <a href="${APP_URL}/dashboard" style="display:inline-block;padding:16px 42px;background:linear-gradient(135deg,#7C3AED,#6D28D9);border-radius:12px;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;letter-spacing:0.2px;">
                      Acessar meu dashboard
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.25);border-radius:10px;padding:14px 18px;">
                    <span style="font-size:12px;color:#9CA3AF;line-height:1.6;">
                      Dica: se o acesso premium nao aparecer imediatamente, saia e entre novamente na conta.
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding-top:28px;">
              <p style="font-size:12px;color:#4B5563;margin:0 0 6px;">
                Enviado por <strong style="color:#6B7280;">CalcMaster</strong>
              </p>
              <p style="font-size:11px;color:#374151;margin:0;">
                © 2026 CalcMaster. Todos os direitos reservados.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

async function sendSubscriptionActivatedEmail(params: {
  toEmail: string
  customerName: string
  plan: 'monthly' | 'annual'
  expiresAtISO: string
  productName: string
}) {
  if (!RESEND_API_KEY || !RESEND_FROM_EMAIL) return

  try {
    const planName = planLabel(params.plan)
    const expiresAt = formatDateBR(params.expiresAtISO)
    const subject = params.plan === 'annual'
      ? 'Assinatura anual ativada - CalcMaster'
      : 'Assinatura mensal ativada - CalcMaster'

    const html = buildSubscriptionActivatedEmailHTML({
      customerName: params.customerName,
      plan: params.plan,
      expiresAtISO: params.expiresAtISO,
      productName: params.productName,
    })

    const text = [
      `Ola, ${params.customerName}.`,
      `Seu pagamento foi aprovado e seu acesso premium no ${params.productName} esta ativo.`,
      `Plano: ${planName}.`,
      `Validade atual: ${expiresAt}.`,
      `Acesse: ${APP_URL}/dashboard`,
    ].join('\n')

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: RESEND_FROM_EMAIL,
        to: [params.toEmail],
        subject,
        html,
        text,
      }),
    })

    if (!response.ok) {
      const err = await response.text()
      console.error('Resend error:', err)
    }
  } catch (err) {
    console.error('Resend request failed:', err)
  }
}

async function expireProviderEntitlements(userId: string, email: string, nowIso: string) {
  await supabase
    .from('entitlements')
    .update({
      status: 'inactive',
      ends_at: nowIso,
    })
    .eq('status', 'active')
    .neq('provider', 'manual')
    .eq('user_id', userId)

  await supabase
    .from('entitlements')
    .update({
      status: 'inactive',
      ends_at: nowIso,
    })
    .eq('status', 'active')
    .neq('provider', 'manual')
    .is('user_id', null)
    .eq('email', email)
}

async function scheduleProviderEntitlementEnd(userId: string, email: string, endsAtIso: string) {
  await supabase
    .from('entitlements')
    .update({
      ends_at: endsAtIso,
    })
    .eq('status', 'active')
    .neq('provider', 'manual')
    .eq('user_id', userId)

  await supabase
    .from('entitlements')
    .update({
      ends_at: endsAtIso,
    })
    .eq('status', 'active')
    .neq('provider', 'manual')
    .is('user_id', null)
    .eq('email', email)
}

// ─── Identifica plano pelo offer.id ──────────────────────────
function identifyPlan(offerId: string): { plan: 'monthly' | 'annual'; days: number } | null {
  if (offerMatches(offerId, Deno.env.get('CAKTO_OFFER_MONTHLY_ID'))) return { plan: 'monthly', days: 30 }
  if (offerMatches(offerId, Deno.env.get('CAKTO_OFFER_ANNUAL_ID')))  return { plan: 'annual',  days: 365 }
  return null
}

// ─── Converte plan para o legado profiles.plan ───────────────
// Assinaturas novas entram como Pro. Plus so e preservado depois dos 7 dias.
function hasPlusGracePeriodPassed(subscriptionStartedAt: unknown): boolean {
  if (!subscriptionStartedAt) return false
  const startedAt = new Date(String(subscriptionStartedAt))
  if (Number.isNaN(startedAt.getTime())) return false
  return Date.now() - startedAt.getTime() >= 7 * 86400000
}

function planToLegacy(currentPlan: unknown, subscriptionStartedAt: unknown): 'pro' | 'plus' {
  return currentPlan === 'plus' && hasPlusGracePeriodPassed(subscriptionStartedAt) ? 'plus' : 'pro'
}

// ─── Handler principal ────────────────────────────────────────
Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  try {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return new Response('Invalid JSON', { status: 400 })
  }

  // 1. Validação de secret (aceita body.secret, X-Webhook-Secret ou Authorization: Bearer)
  // Suporta múltiplos valores em CAKTO_WEBHOOK_SECRET separados por vírgula
  // para facilitar rotação sem downtime.
  const configuredSecret = Deno.env.get('CAKTO_WEBHOOK_SECRET') ?? ''
  const incomingSecret = extractIncomingSecret(req, body)
  if (!isSecretValid(incomingSecret, configuredSecret)) {
    console.error('Webhook: secret inválido')
    return new Response('Unauthorized', { status: 401 })
  }

  const data     = asRecord(body.data ?? body)
  const customer = asRecord(data.customer ?? body.customer ?? data.buyer ?? body.buyer)
  const offer    = asRecord(data.offer ?? body.offer ?? data.product_offer ?? body.product_offer)
  const product  = asRecord(data.product ?? body.product)
  const event    = normalizeEvent(firstNonEmpty(body.event, body.event_name, body.type, data.event, data.event_name, data.type), data)
  const txId     = firstNonEmpty(data.id, data.transaction_id, data.order_id, data.sale_id, body.id)
  const email    = firstNonEmpty(
    customer.email,
    getString(data, 'customer.email'),
    getString(data, 'buyer.email'),
    data.customer_email,
    data.buyer_email,
    data.email,
    body.customer_email,
    body.email,
  ).toLowerCase()
  const offerId  = firstNonEmpty(
    offer.id,
    offer.offer_id,
    data.offer_id,
    data.plan_id,
    data.product_id,
    getString(data, 'offer.id'),
    getString(data, 'product.offer_id'),
  )

  // 2. Log imediato do payload bruto (antes de qualquer lógica)
  const { data: logRow, error: logError } = await supabase
    .from('webhook_events')
    .insert({
      event_type:     event,
      transaction_id: txId || null,
      payload:        body,
      customer_email: email || null,
      offer_id:       offerId || null,
    })
    .select('id')
    .single()

  if (logError) {
    console.error('Erro ao logar webhook_event:', logError.message)
    // Não interrompe — continua processamento
  }

  const logId = logRow?.id as string | undefined

  // 3. Idempotência: se esse txId já foi processado com sucesso, retorna 200
  if (txId) {
    const { data: existing } = await supabase
      .from('webhook_events')
      .select('id')
      .eq('transaction_id', txId)
      .eq('processed', true)
      .neq('id', logId ?? '')
      .maybeSingle()

    if (existing) {
      console.log(`Evento ${txId} já processado — ignorando`)
      await markProcessed(logId, null)
      return json200({ ok: true, message: 'already_processed' })
    }
  }

  // 4. Eventos apenas logados (sem ação no profile)
  if (event === EVENT_NAMES.PURCHASE_REFUSED) {
    await markProcessed(logId, 'purchase_refused_no_action')
    return json200({ ok: true, message: 'logged_only' })
  }

  // 5. Validações mínimas para eventos que afetam o profile
  const actionableEvents = [
    EVENT_NAMES.PURCHASE_APPROVED,
    EVENT_NAMES.SUBSCRIPTION_RENEWED,
    EVENT_NAMES.SUBSCRIPTION_RENEWAL_REFUSED,
    EVENT_NAMES.SUBSCRIPTION_CANCELED,
    EVENT_NAMES.REFUND,
    EVENT_NAMES.CHARGEBACK,
  ]

  if (!actionableEvents.includes(event as never)) {
    console.warn(`Evento desconhecido: ${event}`)
    await markProcessed(logId, 'unknown_event')
    return json200({ ok: true, message: 'unknown_event' })
  }

  if (!email) {
    await markProcessed(logId, 'missing_email')
    return json200({ ok: true, message: 'missing_email' })
  }

  // 6. Busca profile pelo email
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, plan, subscription_status, subscription_expires_at, subscription_started_at')
    .eq('email', email)
    .maybeSingle()

  if (!profile) {
    // Usuário ainda não tem conta — mantém log com user_not_found
    // O trigger trg_link_pending_webhook_events reprocessará ao cadastrar
    // Salva o plano resolvido no offer_id para o trigger usar depois
    const planInfo = identifyPlan(offerId)
    if ((event === EVENT_NAMES.PURCHASE_APPROVED || event === EVENT_NAMES.SUBSCRIPTION_RENEWED) && !planInfo) {
      await markProcessed(logId, `unknown_offer_id:${offerId}`)
      return json200({ ok: true, message: 'unknown_offer_id' })
    }
    const resolvedOfferLabel = planInfo?.plan ?? offerId
    await supabase
      .from('webhook_events')
      .update({ offer_id: resolvedOfferLabel })
      .eq('id', logId ?? '')
    await markProcessed(logId, 'user_not_found')
    console.log(`Usuário não encontrado para ${email} — aguardando cadastro`)
    return json200({ ok: true, message: 'user_not_found' })
  }

  const userId = profile.id as string

  // 7. Processa evento
  let profileUpdate: Record<string, unknown> = {}
  let processingError: string | null = null
  let activationEmailPayload: {
    toEmail: string
    customerName: string
    plan: 'monthly' | 'annual'
    expiresAtISO: string
    productName: string
  } | null = null

  if (event === EVENT_NAMES.PURCHASE_APPROVED || event === EVENT_NAMES.SUBSCRIPTION_RENEWED) {
    const planInfo = identifyPlan(offerId)

    if (!planInfo) {
      console.warn(`offer.id desconhecido: ${offerId}`)
      await markProcessed(logId, `unknown_offer_id:${offerId}`)
      return json200({ ok: true, message: 'unknown_offer_id' })
    }

    let expiresAt: Date

    if (event === EVENT_NAMES.SUBSCRIPTION_RENEWED && profile.subscription_expires_at) {
      // Renova a partir do expires_at atual (não do NOW)
      const current = new Date(profile.subscription_expires_at as string)
      expiresAt = new Date(current.getTime() + planInfo.days * 86400000)
    } else {
      expiresAt = new Date(Date.now() + planInfo.days * 86400000)
    }

    const keepStartedAt =
      !!profile.subscription_started_at
      && (
        profile.plan === 'pro'
        || profile.plan === 'plus'
        || profile.subscription_status === 'active'
      )
    const subscriptionStartedAt = keepStartedAt
      ? String(profile.subscription_started_at)
      : new Date().toISOString()

    profileUpdate = {
      subscription_status:    'active',
      subscription_plan:      planInfo.plan,
      subscription_expires_at: expiresAt.toISOString(),
      subscription_started_at: subscriptionStartedAt,
      cakto_last_offer_id:    offerId,
      // Mantém plan legado em sincronia (AuthContext usa plan: 'pro'|'plus')
      plan: planToLegacy(profile.plan, subscriptionStartedAt),
    }

    if (event === EVENT_NAMES.PURCHASE_APPROVED) {
      const customerName = String(customer.name ?? customer.first_name ?? 'Aluno(a)').trim() || 'Aluno(a)'
      const productName = PRODUCT_CONFIGS[String(product.id ?? 'default')]?.name ?? PRODUCT_CONFIGS.default.name
      activationEmailPayload = {
        toEmail: email,
        customerName,
        plan: planInfo.plan,
        expiresAtISO: expiresAt.toISOString(),
        productName,
      }
    }

  } else if (event === EVENT_NAMES.SUBSCRIPTION_RENEWAL_REFUSED) {
    // Nao revoga imediatamente: a Cakto pode tentar novas cobrancas antes do cancelamento final.
    // O cron de manutencao cobre o vencimento puro se o status continuar ativo.
    profileUpdate = {}

  } else if (event === EVENT_NAMES.SUBSCRIPTION_CANCELED) {
    // Mantém acesso até expires_at — só muda o status
    profileUpdate = {
      subscription_status: 'cancelled',
    }

  } else if (event === EVENT_NAMES.REFUND || event === EVENT_NAMES.CHARGEBACK) {
    // Acesso revogado imediatamente
    profileUpdate = {
      subscription_status:     'expired',
      subscription_expires_at: new Date().toISOString(),
      plan:                    'started',
    }
  }

  if (Object.keys(profileUpdate).length > 0) {
    const { error: updateError } = await supabase
      .from('profiles')
      .update(profileUpdate)
      .eq('id', userId)

    if (updateError) {
      console.error('Erro ao atualizar profile:', updateError.message)
      processingError = `db_error:${updateError.message}`
    }
  }

  if (!processingError && activationEmailPayload) {
    await sendSubscriptionActivatedEmail(activationEmailPayload)
  }

  if (!processingError && event === EVENT_NAMES.SUBSCRIPTION_CANCELED) {
    const endsAtIso = String(profile.subscription_expires_at ?? '')
    if (endsAtIso) {
      await scheduleProviderEntitlementEnd(userId, email, endsAtIso)
    }
  }

  if (!processingError && (event === EVENT_NAMES.REFUND || event === EVENT_NAMES.CHARGEBACK)) {
    await expireProviderEntitlements(userId, email, new Date().toISOString())
  }

  // 8. Audit log no sistema legado
  const { error: auditError } = await supabase.from('audit_logs').insert({
    action:    `cakto_${event}`,
    entity:    'subscription',
    entity_id: isUUID(txId) ? txId : userId,
    meta:      { email, offer_id: offerId, transaction_id: txId || null, product_id: product.id ?? null },
  })
  if (auditError) {
    console.error('Audit insert error:', auditError.message)
  }

  await markProcessed(logId, processingError)

  return json200({ ok: true, event, email, processed: !processingError })
  } catch (err) {
    const requestId = crypto.randomUUID()
    console.error(`Unhandled cakto-webhook error [${requestId}]:`, err)
    return new Response(JSON.stringify({ ok: false, error: 'internal_error', requestId }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
})

// ─── Helpers ─────────────────────────────────────────────────

async function markProcessed(logId: string | undefined, error: string | null) {
  if (!logId) return
  await supabase
    .from('webhook_events')
    .update({
      processed:        error === null || error === 'purchase_refused_no_action' || error === 'unknown_event' || error === 'already_processed',
      processing_error: error,
      processed_at:     new Date().toISOString(),
    })
    .eq('id', logId)
}

function json200(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}


