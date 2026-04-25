import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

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
  if (!isUUID(userId)) {
    return json({ ok: false, error: 'invalid_user_id' }, 400)
  }

  if (userId === actor.id) {
    return json({ ok: false, error: 'cannot_delete_self' }, 400)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('email, plan')
    .eq('id', userId)
    .maybeSingle()

  const { error: deleteError } = await supabase.auth.admin.deleteUser(userId)
  if (deleteError) {
    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      action: 'delete_failed',
      entity: 'auth.users',
      entity_id: userId,
      meta: {
        email: profile?.email ?? null,
        plan: profile?.plan ?? null,
        error: deleteError.message,
      },
    })

    return json({ ok: false, error: 'delete_failed', message: deleteError.message }, 500)
  }

  await supabase.from('audit_logs').insert({
    actor_id: actor.id,
    action: 'delete',
    entity: 'auth.users',
    entity_id: userId,
    meta: {
      email: profile?.email ?? null,
      plan: profile?.plan ?? null,
    },
  })

  return json({ ok: true })
})
