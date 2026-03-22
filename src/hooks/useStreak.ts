import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { getStreakMultiplier } from '@/constants/xp-rules'

export interface StreakState {
  current: number
  max: number
  multiplier: number
  freezesAvailable: number
  isLoading: boolean
}

export function useStreak(userId: string | undefined): StreakState {
  const [state, setState] = useState<StreakState>({
    current: 0, max: 0, multiplier: 1, freezesAvailable: 0, isLoading: true
  })

  useEffect(() => {
    if (!userId) { setState(s => ({ ...s, isLoading: false })); return }

    function fetch() {
      supabase
        .from('profiles')
        .select('streak_current, streak_max, streak_freeze_count')
        .eq('id', userId as string)
        .single()
        .then(({ data }) => {
          if (!data) return
          setState({
            current:          data.streak_current,
            max:              data.streak_max,
            multiplier:       getStreakMultiplier(data.streak_current),
            freezesAvailable: data.streak_freeze_count,
            isLoading:        false,
          })
        })
    }

    fetch()
    window.addEventListener('calcmaster:refresh', fetch)
    return () => window.removeEventListener('calcmaster:refresh', fetch)
  }, [userId])

  return state
}
