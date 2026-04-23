import { supabase } from './supabase'

export async function logAudit(
  actorId: string | null,
  action: string,
  entity: string,
  entityId: string | null,
  meta?: Record<string, unknown>,
) {
  const { error } = await (supabase as any).from('audit_logs').insert({
    actor_id: actorId,
    action,
    entity,
    entity_id: entityId,
    meta: meta ?? null,
  })
  if (error) console.error('[audit] insert failed:', error)
}
