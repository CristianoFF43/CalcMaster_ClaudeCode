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

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

// ─── Nomes dos eventos conforme a Cakto envia no campo "event".
// Se o primeiro evento de teste revelar nomes diferentes, ajustar aqui.
const EVENT_NAMES = {
  PURCHASE_APPROVED:     'purchase_approved',     // Painel: "Compra aprovada"
  PURCHASE_REFUSED:      'purchase_refused',       // Painel: "Compra recusada"
  REFUND:                'refund',                 // Painel: "Reembolso"
  CHARGEBACK:            'chargeback',             // Painel: "Chargeback"
  SUBSCRIPTION_RENEWED:  'subscription_renewed',   // Painel: "Assinatura renovada"
  SUBSCRIPTION_CANCELED: 'subscription_canceled',  // Painel: "Assinatura cancelada"
} as const

// ─── Mapeamento de produtos — preparado para múltiplos produtos futuros
// Adicionar novos produtos aqui (ex: Mulher Soberana) sem tocar na lógica principal
const PRODUCT_CONFIGS: Record<string, { name: string }> = {
  // CalcMaster — único produto ativo por ora
  // O product.id real virá nos payloads de teste
  default: { name: 'CalcMaster' },
}

// ─── Identifica plano pelo offer.id ──────────────────────────
function identifyPlan(offerId: string): { plan: 'monthly' | 'annual'; days: number } | null {
  if (offerId === Deno.env.get('CAKTO_OFFER_MONTHLY_ID')) return { plan: 'monthly', days: 30 }
  if (offerId === Deno.env.get('CAKTO_OFFER_ANNUAL_ID'))  return { plan: 'annual',  days: 365 }
  return null
}

// ─── Converte plan para o legado profiles.plan ───────────────
// Ambos os planos começam em 'pro'; Plus é desbloqueado após 7 dias de assinatura ativa
function planToLegacy(_plan: 'monthly' | 'annual'): 'pro' {
  return 'pro'
}

// ─── Handler principal ────────────────────────────────────────
Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return new Response('Invalid JSON', { status: 400 })
  }

  // 1. Validação de secret (campo no corpo JSON, padrão Cakto)
  const secret = Deno.env.get('CAKTO_WEBHOOK_SECRET') ?? ''
  if (!secret || body.secret !== secret) {
    console.error('Webhook: secret inválido')
    return new Response('Unauthorized', { status: 401 })
  }

  const event   = String(body.event ?? '')
  const data    = (body.data ?? {}) as Record<string, unknown>
  const txId    = String(data.id ?? '')
  const customer = (data.customer ?? {}) as Record<string, unknown>
  const offer    = (data.offer   ?? {}) as Record<string, unknown>
  const product  = (data.product ?? {}) as Record<string, unknown>
  const email    = String(customer.email ?? '').toLowerCase().trim()
  const offerId  = String(offer.id ?? '')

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
    .select('id, plan, subscription_status, subscription_expires_at')
    .eq('email', email)
    .maybeSingle()

  if (!profile) {
    // Usuário ainda não tem conta — mantém log com user_not_found
    // O trigger trg_link_pending_webhook_events reprocessará ao cadastrar
    // Salva o plano resolvido no offer_id para o trigger usar depois
    const planInfo = identifyPlan(offerId)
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

    profileUpdate = {
      subscription_status:    'active',
      subscription_plan:      planInfo.plan,
      subscription_expires_at: expiresAt.toISOString(),
      subscription_started_at: new Date().toISOString(),
      cakto_last_offer_id:    offerId,
      // Mantém plan legado em sincronia (AuthContext usa plan: 'pro'|'plus')
      plan: planToLegacy(planInfo.plan),
    }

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

  // 8. Audit log no sistema legado
  await supabase.from('audit_logs').insert({
    action:    `cakto_${event}`,
    entity:    'subscription',
    entity_id: txId || userId,
    meta:      { email, offer_id: offerId, product_id: product.id ?? null },
  }).catch(() => {}) // non-blocking

  await markProcessed(logId, processingError)

  return json200({ ok: true, event, email, processed: !processingError })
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
