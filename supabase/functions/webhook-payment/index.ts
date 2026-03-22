// ============================================================
// CalcMaster — Edge Function: webhook-payment
// Recebe eventos de pagamento (Cakto, Hotmart, Kiwify, Ticto, Stripe)
// Atualiza entitlements e sincroniza plano do usuário
//
// URL de invocação: POST /functions/v1/webhook-payment?provider=cakto
// Autenticação: Bearer token via WEBHOOK_SECRET no env
// ============================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL    = Deno.env.get('SUPABASE_URL')!
const SUPABASE_KEY    = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const WEBHOOK_SECRET  = Deno.env.get('WEBHOOK_SECRET') ?? ''

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

// ─── Mapeamento de plan_id → plano interno ───────────────────
function resolvePlan(planId: string | null | undefined): 'pro' | 'plus' {
  const id = (planId ?? '').toLowerCase()
  if (id.includes('plus') || id.includes('lifetime') || id.includes('vitalicio')) return 'plus'
  return 'pro'
}

// ─── Parsers por plataforma ───────────────────────────────────

interface NormalizedEvent {
  provider: string
  orderId: string
  email: string
  planId: string | null
  status: 'active' | 'inactive' | 'refunded' | 'chargeback' | 'expired'
  startsAt: string | null
  endsAt: string | null
}

function parseCakto(body: Record<string, unknown>): NormalizedEvent {
  const data = (body.data ?? body) as Record<string, unknown>
  return {
    provider: 'cakto',
    orderId:  String(data.order_id ?? data.id ?? ''),
    email:    String(data.customer_email ?? data.email ?? ''),
    planId:   String(data.product_id ?? data.plan_id ?? ''),
    status:   mapStatus(String(data.status ?? 'active')),
    startsAt: String(data.approved_at ?? data.created_at ?? new Date().toISOString()),
    endsAt:   null,
  }
}

function parseHotmart(body: Record<string, unknown>): NormalizedEvent {
  const data = (body.data ?? body) as Record<string, unknown>
  const buyer = (data.buyer ?? {}) as Record<string, unknown>
  const prod  = (data.product ?? {}) as Record<string, unknown>
  return {
    provider: 'hotmart',
    orderId:  String(data.purchase_code ?? data.id ?? ''),
    email:    String(buyer.email ?? ''),
    planId:   String(prod.id ?? prod.name ?? ''),
    status:   mapStatusHotmart(String(data.purchase_status ?? 'APPROVED')),
    startsAt: new Date().toISOString(),
    endsAt:   null,
  }
}

function parseKiwify(body: Record<string, unknown>): NormalizedEvent {
  const order = (body.order ?? body) as Record<string, unknown>
  const customer = (order.customer ?? {}) as Record<string, unknown>
  return {
    provider: 'kiwify',
    orderId:  String(order.order_id ?? order.id ?? ''),
    email:    String(customer.email ?? ''),
    planId:   String((order.product as Record<string,unknown>)?.id ?? ''),
    status:   mapStatus(String(order.order_status ?? 'paid')),
    startsAt: String(order.approved_date ?? new Date().toISOString()),
    endsAt:   null,
  }
}

function parseTicto(body: Record<string, unknown>): NormalizedEvent {
  return {
    provider: 'ticto',
    orderId:  String(body.order_id ?? body.id ?? ''),
    email:    String(body.email ?? body.customer_email ?? ''),
    planId:   String(body.product_id ?? ''),
    status:   mapStatus(String(body.status ?? 'approved')),
    startsAt: new Date().toISOString(),
    endsAt:   null,
  }
}

function parseStripe(body: Record<string, unknown>): NormalizedEvent {
  const obj  = (body.data as Record<string,unknown>)?.object as Record<string, unknown> ?? {}
  const meta = (obj.metadata ?? {}) as Record<string, string>
  const eventType = String(body.type ?? '')
  let status: NormalizedEvent['status'] = 'active'
  if (eventType.includes('deleted') || eventType.includes('canceled')) status = 'expired'
  if (eventType.includes('refund')) status = 'refunded'
  if (eventType.includes('dispute')) status = 'chargeback'
  return {
    provider: 'stripe',
    orderId:  String(obj.id ?? ''),
    email:    String(obj.customer_email ?? meta.email ?? ''),
    planId:   String(meta.plan_id ?? obj.plan?.id ?? ''),
    status,
    startsAt: obj.current_period_start
      ? new Date(Number(obj.current_period_start) * 1000).toISOString()
      : new Date().toISOString(),
    endsAt: obj.current_period_end
      ? new Date(Number(obj.current_period_end) * 1000).toISOString()
      : null,
  }
}

function mapStatus(raw: string): NormalizedEvent['status'] {
  const s = raw.toLowerCase()
  if (['paid', 'approved', 'active', 'completed', 'complete'].includes(s)) return 'active'
  if (['refunded', 'reversed'].includes(s)) return 'refunded'
  if (['chargeback', 'dispute'].includes(s)) return 'chargeback'
  if (['expired', 'cancelled', 'canceled'].includes(s)) return 'expired'
  return 'inactive'
}

function mapStatusHotmart(raw: string): NormalizedEvent['status'] {
  const s = raw.toUpperCase()
  if (['APPROVED', 'COMPLETE'].includes(s)) return 'active'
  if (['REFUNDED', 'REVERSED'].includes(s)) return 'refunded'
  if (['CHARGEDBACK'].includes(s)) return 'chargeback'
  if (['CANCELLED', 'EXPIRED'].includes(s)) return 'expired'
  return 'inactive'
}

// ─── Handler principal ───────────────────────────────────────

Deno.serve(async (req: Request) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*' } })
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  // Verifica secret (header Authorization: Bearer <secret> ou X-Webhook-Secret)
  const authHeader   = req.headers.get('Authorization') ?? ''
  const secretHeader = req.headers.get('X-Webhook-Secret') ?? ''
  const token = authHeader.replace('Bearer ', '').trim() || secretHeader
  if (WEBHOOK_SECRET && token !== WEBHOOK_SECRET) {
    return new Response('Unauthorized', { status: 401 })
  }

  const url      = new URL(req.url)
  const provider = url.searchParams.get('provider') ?? 'unknown'

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return new Response('Invalid JSON', { status: 400 })
  }

  // Parse por plataforma
  let event: NormalizedEvent
  try {
    switch (provider) {
      case 'cakto':   event = parseCakto(body);   break
      case 'hotmart': event = parseHotmart(body);  break
      case 'kiwify':  event = parseKiwify(body);   break
      case 'ticto':   event = parseTicto(body);    break
      case 'stripe':  event = parseStripe(body);   break
      default:
        // Fallback genérico
        event = {
          provider,
          orderId:  String(body.order_id ?? body.id ?? ''),
          email:    String(body.email ?? body.customer_email ?? ''),
          planId:   String(body.plan_id ?? body.product_id ?? ''),
          status:   mapStatus(String(body.status ?? 'active')),
          startsAt: new Date().toISOString(),
          endsAt:   null,
        }
    }
  } catch (e) {
    return new Response(`Parse error: ${e}`, { status: 422 })
  }

  if (!event.email) {
    return new Response('Missing email in payload', { status: 422 })
  }

  // 1. Upsert entitlement
  const { error: entError } = await supabase
    .from('entitlements')
    .upsert({
      email:             event.email.toLowerCase(),
      provider:          event.provider,
      external_order_id: event.orderId,
      plan_id:           event.planId,
      status:            event.status,
      starts_at:         event.startsAt,
      ends_at:           event.endsAt,
      updated_at:        new Date().toISOString(),
    }, { onConflict: 'provider,external_order_id' })

  if (entError) {
    console.error('Entitlement upsert error:', entError)
    return new Response(`DB error: ${entError.message}`, { status: 500 })
  }

  // 2. Encontra usuário pelo email
  const { data: profileRow } = await supabase
    .from('profiles')
    .select('id, plan')
    .eq('email', event.email.toLowerCase())
    .maybeSingle()

  if (profileRow?.id) {
    let newPlan: string = profileRow.plan

    if (event.status === 'active') {
      const resolvedPlan = resolvePlan(event.planId)
      const priority: Record<string, number> = { started: 0, pro: 1, plus: 2 }
      if ((priority[resolvedPlan] ?? 0) > (priority[profileRow.plan] ?? 0)) {
        newPlan = resolvedPlan
      }
    } else if (['refunded', 'chargeback', 'expired', 'inactive'].includes(event.status)) {
      // Verifica se ainda tem outro entitlement ativo antes de rebaixar
      const { data: remaining } = await supabase
        .from('entitlements')
        .select('plan_id, status, ends_at')
        .eq('email', event.email.toLowerCase())
        .eq('status', 'active')

      const stillActive = (remaining ?? []).some(r => {
        if (!r.ends_at) return true
        return new Date(r.ends_at).getTime() > Date.now()
      })

      if (!stillActive) newPlan = 'started'
    }

    if (newPlan !== profileRow.plan) {
      const update: Record<string, unknown> = { plan: newPlan }
      if (newPlan === 'pro') update['pro_started_at'] = new Date().toISOString()
      await supabase.from('profiles').update(update).eq('id', profileRow.id)
    }

    // 3. Link entitlement → user_id (se ainda não estiver vinculado)
    await supabase
      .from('entitlements')
      .update({ user_id: profileRow.id })
      .eq('email', event.email.toLowerCase())
      .is('user_id', null)
  }

  // 4. Audit log
  await supabase.from('audit_logs').insert({
    action:    `webhook_${event.status}`,
    entity:    'entitlement',
    entity_id: event.orderId,
    meta:      { provider: event.provider, email: event.email, plan_id: event.planId },
  })

  return new Response(JSON.stringify({ ok: true, provider, email: event.email, status: event.status }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
})
