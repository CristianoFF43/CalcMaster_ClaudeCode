import { supabase } from '@/lib/supabase'

export type ManagedPlan = 'started' | 'pro' | 'plus'

export async function adminSetUserAccess(userId: string, targetPlan: ManagedPlan) {
  const { data, error } = await supabase.functions.invoke('admin-manage-access', {
    body: { userId, targetPlan },
  })

  if (error) {
    // Tenta extrair o JSON de erro retornado pela Edge Function (FunctionsHttpError)
    let detail = ''
    try {
      const ctx = (error as { context?: { json?: () => Promise<unknown> } }).context
      if (ctx?.json) {
        const parsed = await ctx.json() as { error?: string; message?: string }
        if (parsed?.error) detail = parsed.message ? `${parsed.error}: ${parsed.message}` : parsed.error
      }
    } catch {}
    throw new Error(detail || error.message || 'admin_manage_access_failed')
  }

  if (data && typeof data === 'object' && 'ok' in data && !(data as { ok: boolean }).ok) {
    const payload = data as { error?: string; message?: string }
    throw new Error(payload.message || payload.error || 'admin_manage_access_failed')
  }
}
