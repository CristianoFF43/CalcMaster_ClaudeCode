import { supabase } from '@/lib/supabase'

export type ManagedPlan = 'started' | 'pro' | 'plus'

export async function adminSetUserAccess(userId: string, targetPlan: ManagedPlan) {
  const { error } = await supabase.functions.invoke('admin-manage-access', {
    body: { userId, targetPlan },
  })

  if (error) {
    throw error
  }
}
