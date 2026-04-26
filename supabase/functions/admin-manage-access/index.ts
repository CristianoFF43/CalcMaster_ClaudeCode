import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type TargetPlan = 'started' | 'pro' | 'plus'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function isUUID(value: unknown): value is string {
  return typeof value === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

function isTargetPlan(value: unknown): value is TargetPlan {
  return value === 'started' || value === 'pro' || value === 'plus'
}

async function deactivateActiveEntitlements(userId: string, email: string, nowIso: string): Promise<string | null> {
  const { error: byUserError } = await supabase
    .from('entitlements')
    .update({
      status: 'inactive',
      ends_at: nowIso,
    })
    .eq('status', 'active')
    .eq('user_id', userId)
  if (byUserError) return byUserError.message

  const { error: byEmailError } = await supabase
    .from('entitlements')
    .update({
      status: 'inactive',
      ends_at: nowIso,
    })
    .eq('status', 'active')
    .is('user_id', null)
    .eq('email', email)
  if (byEmailError) return byEmailError.message

  return null
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return json({ ok: false, error: 'method_not_allowed' }, 405)
  }

  const authHeader = req.headers.get('Authorization') ?? ''
  const jwt = authHeader.replace(/^Bearer\s+/i, '').trim()
  if (!jwt) {
    return json({ ok: false, error: 'missing_authorization' }, 401)
  }

  const { data: authData, error: authError } = await supabase.auth.getUser(jwt)
  const actor = authData.user
  if (authError || !actor) {
    return json({ ok: false, error: 'invalid_authorization' }, 401)
  }

  const { data: roleRow } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', actor.id)
    .eq('role', 'admin')
    .maybeSingle()

  if (roleRow?.role !== 'admin') {
    return json({ ok: false, error: 'forbidden' }, 403)
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400)
  }

  const userId = body.userId
  const targetPlan = body.targetPlan

  if (!isUUID(userId)) {
    return json({ ok: false, error: 'invalid_user_id' }, 400)
  }

  if (!isTargetPlan(targetPlan)) {
    return json({ ok: false, error: 'invalid_target_plan' }, 400)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select(`
      id,
      email,
      plan,
      subscription_status,
      subscription_plan,
      subscription_started_at,
      subscription_expires_at,
      cakto_last_offer_id
    `)
    .eq('id', userId)
    .maybeSingle()

  if (!profile?.email) {
    return json({ ok: false, error: 'user_not_found' }, 404)
  }

  const nowIso = new Date().toISOString()
  const normalizedEmail = String(profile.email).toLowerCase()

  if (targetPlan === 'started') {
    const nextSubscriptionStatus = profile.subscription_status === 'active' || profile.subscription_status === 'cancelled'
      ? 'expired'
      : 'free'

    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        plan: 'started',
        subscription_status: nextSubscriptionStatus,
        subscription_plan: null,
        subscription_started_at: null,
        subscription_expires_at: nextSubscriptionStatus === 'expired' ? nowIso : null,
        cakto_last_offer_id: null,
      })
      .eq('id', userId)

    if (profileError) {
      return json({ ok: false, error: 'profile_update_failed', message: profileError.message }, 500)
    }

    const deactivateError = await deactivateActiveEntitlements(userId, normalizedEmail, nowIso)
    if (deactivateError) {
      return json({ ok: false, error: 'entitlement_update_failed', message: deactivateError }, 500)
    }
  } else {
    const deactivateError = await deactivateActiveEntitlements(userId, normalizedEmail, nowIso)
    if (deactivateError) {
      return json({ ok: false, error: 'entitlement_update_failed', message: deactivateError }, 500)
    }

    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        plan: targetPlan,
        subscription_status: 'free',
        subscription_plan: null,
        subscription_started_at: null,
        subscription_expires_at: null,
        cakto_last_offer_id: null,
      })
      .eq('id', userId)

    if (profileError) {
      return json({ ok: false, error: 'profile_update_failed', message: profileError.message }, 500)
    }

    const { error: insertEntitlementError } = await supabase
      .from('entitlements')
      .insert({
        user_id: userId,
        email: normalizedEmail,
        provider: 'manual',
        external_order_id: `manual_${userId}_${Date.now()}`,
        plan_id: targetPlan,
        status: 'active',
        starts_at: nowIso,
        ends_at: null,
      })

    if (insertEntitlementError) {
      return json({ ok: false, error: 'entitlement_insert_failed', message: insertEntitlementError.message }, 500)
    }
  }

  await supabase.from('audit_logs').insert({
    actor_id: actor.id,
    action: targetPlan === 'started' ? 'revoke_access' : 'grant_access',
    entity: 'profiles',
    entity_id: userId,
    meta: {
      email: normalizedEmail,
      from_plan: profile.plan ?? null,
      to_plan: targetPlan,
      previous_subscription_status: profile.subscription_status ?? null,
      previous_subscription_expires_at: profile.subscription_expires_at ?? null,
    },
  })

  return json({ ok: true })
})
