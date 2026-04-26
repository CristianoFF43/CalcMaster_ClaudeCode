import { supabase } from '@/lib/supabase'

export async function adminSetUserRole(userId: string, makeAdmin: boolean) {
  const { data, error } = await supabase.functions.invoke('admin-manage-role', {
    body: { userId, makeAdmin },
  })

  if (error) {
    throw error
  }

  if (data?.ok === false) {
    throw new Error(data.message ?? data.error ?? 'role_update_failed')
  }

  return data
}
