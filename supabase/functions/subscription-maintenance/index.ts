import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function parseSecretCandidates(value: string | undefined): string[] {
  return String(value ?? '')
    .split(',')
    .map(v => v.trim())
    .filter(Boolean)
}

function extractIncomingSecret(req: Request): string {
  const urlSecret = new URL(req.url).searchParams.get('secret')?.trim() ?? ''
  if (urlSecret) return urlSecret

  const xWebhook = req.headers.get('x-webhook-secret')?.trim() ?? ''
  if (xWebhook) return xWebhook

  const auth = req.headers.get('authorization') ?? req.headers.get('Authorization') ?? ''
  return auth.replace(/^Bearer\s+/i, '').trim()
}

function isSecretValid(incomingSecret: string, configuredValue: string | undefined): boolean {
  const received = String(incomingSecret ?? '').trim()
  if (!received) return false
  const allowed = parseSecretCandidates(configuredValue)
  if (!allowed.length) return false
  return allowed.includes(received)
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return json({ ok: false, error: 'method_not_allowed' }, 405)
  }

  const configuredSecret = Deno.env.get('SUBSCRIPTION_MAINTENANCE_SECRET') ?? ''
  const incomingSecret = extractIncomingSecret(req)
  if (!isSecretValid(incomingSecret, configuredSecret)) {
    return json({ ok: false, error: 'unauthorized' }, 401)
  }

  const nowIso = new Date().toISOString()

  const { data: endingEntitlements, error: endingEntitlementsError } = await supabase
    .from('entitlements')
    .select('id')
    .eq('status', 'active')
    .neq('provider', 'manual')
    .not('ends_at', 'is', null)
    .lte('ends_at', nowIso)

  if (endingEntitlementsError) {
    return json({ ok: false, error: 'entitlements_select_failed', message: endingEntitlementsError.message }, 500)
  }

  if ((endingEntitlements ?? []).length > 0) {
    const ids = endingEntitlements!.map(row => row.id)
    const { error: entitlementUpdateError } = await supabase
      .from('entitlements')
      .update({
        status: 'inactive',
      })
      .in('id', ids)

    if (entitlementUpdateError) {
      return json({ ok: false, error: 'entitlements_update_failed', message: entitlementUpdateError.message }, 500)
    }
  }

  const { data: expiredProfiles, error: expiredProfilesError } = await supabase
    .from('profiles')
    .select('id, email')
    .in('subscription_status', ['active', 'cancelled'])
    .lte('subscription_expires_at', nowIso)

  if (expiredProfilesError) {
    return json({ ok: false, error: 'profiles_select_failed', message: expiredProfilesError.message }, 500)
  }

  let expiredProfileCount = 0
  let expiredEntitlementCount = (endingEntitlements ?? []).length

  for (const profile of expiredProfiles ?? []) {
    const { error: profileUpdateError } = await supabase
      .from('profiles')
      .update({
        subscription_status: 'expired',
        plan: 'started',
      })
      .eq('id', profile.id)

    if (profileUpdateError) {
      console.error('subscription-maintenance profile update failed:', profile.id, profileUpdateError.message)
      continue
    }

    expiredProfileCount += 1

    const normalizedEmail = String(profile.email ?? '').toLowerCase()

    const { error: entByUserError } = await supabase
      .from('entitlements')
      .update({
        status: 'inactive',
        ends_at: nowIso,
      })
      .eq('status', 'active')
      .neq('provider', 'manual')
      .eq('user_id', profile.id)

    if (!entByUserError) {
      expiredEntitlementCount += 1
    }

    if (normalizedEmail) {
      await supabase
        .from('entitlements')
        .update({
          status: 'inactive',
          ends_at: nowIso,
        })
        .eq('status', 'active')
        .neq('provider', 'manual')
        .is('user_id', null)
        .eq('email', normalizedEmail)
    }

    await supabase.from('audit_logs').insert({
      action: 'subscription_expired_maintenance',
      entity: 'profiles',
      entity_id: profile.id,
      meta: {
        email: normalizedEmail || null,
        executed_at: nowIso,
      },
    })
  }

  return json({
    ok: true,
    expiredProfileCount,
    expiredEntitlementCount,
    executedAt: nowIso,
  })
})
