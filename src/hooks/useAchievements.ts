import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Achievement } from '@/types/gamification.types'

export interface UserAchievementWithData extends Achievement {
  unlocked_at: string
}

export function useAchievements(userId: string | undefined) {
  const [unlocked, setUnlocked]   = useState<UserAchievementWithData[]>([])
  const [all, setAll]             = useState<Achievement[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!userId) { setIsLoading(false); return }

    const uid = userId

    function load() {
      Promise.all([
        supabase.from('achievements').select('*').eq('is_active', true),
        (supabase as any).from('user_achievements')
          .select('achievement_id, unlocked_at, achievements(*)')
          .eq('user_id', uid) as Promise<{ data: Array<{ achievement_id: string; unlocked_at: string; achievements: Achievement }> | null }>,
      ]).then(([allRes, unlockedRes]) => {
        setAll((allRes.data ?? []) as Achievement[])
        setUnlocked(
          (unlockedRes.data ?? []).map((u: { achievement_id: string; unlocked_at: string; achievements: Achievement }) => ({
            ...u.achievements,
            unlocked_at: u.unlocked_at,
          }))
        )
        setIsLoading(false)
      })
    }

    load()
    window.addEventListener('calcmaster:refresh', load)
    return () => window.removeEventListener('calcmaster:refresh', load)
  }, [userId])

  return { unlocked, all, isLoading }
}
