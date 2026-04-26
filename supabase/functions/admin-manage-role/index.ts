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

  const { data: actorRole } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', actor.id)
    .eq('role', 'admin')
    .maybeSingle()

  if (actorRole?.role !== 'admin') {
    return json({ ok: false, error: 'forbidden' }, 403)
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400)
  }

  const userId = body.userId
  const makeAdmin = body.makeAdmin

  if (!isUUID(userId)) {
    return json({ ok: false, error: 'invalid_user_id' }, 400)
  }

  if (typeof makeAdmin !== 'boolean') {
    return json({ ok: false, error: 'invalid_make_admin' }, 400)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email')
    .eq('id', userId)
    .maybeSingle()

  if (!profile?.id) {
    return json({ ok: false, error: 'user_not_found' }, 404)
  }

  const { data: existingRole } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .eq('role', 'admin')
    .maybeSingle()

  const alreadyAdmin = existingRole?.role === 'admin'

  const { count: adminCount = 0 } = await supabase
    .from('user_roles')
    .select('user_id', { count: 'exact', head: true })
    .eq('role', 'admin')

  if (makeAdmin) {
    if (!alreadyAdmin && adminCount >= 6) {
      return json({
        ok: false,
        error: 'admin_limit_reached',
        message: 'Limite maximo de 6 administradores atingido.',
      }, 409)
    }

    if (!alreadyAdmin) {
      const { error: insertError } = await supabase
        .from('user_roles')
        .insert({ user_id: userId, role: 'admin' })

      if (insertError) {
        return json({ ok: false, error: 'role_insert_failed', message: insertError.message }, 500)
      }
    }
  } else {
    if (alreadyAdmin && adminCount <= 1) {
      return json({
        ok: false,
        error: 'last_admin_forbidden',
        message: 'O app precisa manter pelo menos 1 administrador ativo.',
      }, 409)
    }

    const { error: deleteError } = await supabase
      .from('user_roles')
      .delete()
      .eq('user_id', userId)
      .eq('role', 'admin')

    if (deleteError) {
      return json({ ok: false, error: 'role_delete_failed', message: deleteError.message }, 500)
    }
  }

  await supabase.from('audit_logs').insert({
    actor_id: actor.id,
    action: makeAdmin ? 'promote_admin' : 'revoke_admin',
    entity: 'user_roles',
    entity_id: userId,
    meta: {
      email: profile.email ?? null,
      role: 'admin',
      make_admin: makeAdmin,
      admin_count_before: adminCount,
    },
  })

  return json({
    ok: true,
    alreadyAdmin,
    adminCount,
  })
})
