import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export interface DailyProgressState {
  completed: number
  goal:      number
  percent:   number
  isLoading: boolean
}

export function useDailyProgress(userId: string | undefined, goal = 3): DailyProgressState {
  const [state, setState] = useState<DailyProgressState>({
    completed: 0, goal, percent: 0, isLoading: true,
  })

  useEffect(() => {
    if (!userId) { setState(s => ({ ...s, isLoading: false })); return }

    async function fetch() {
      const todayStart = new Date()
      todayStart.setHours(0, 0, 0, 0)

      const { data } = await supabase
        .from('user_progress')
        .select('id')
        .eq('user_id', userId as string)
        .gte('last_session_at', todayStart.toISOString())

      const completed = (data ?? []).length
      setState({
        completed,
        goal,
        percent:   Math.min(100, goal > 0 ? Math.round((completed / goal) * 100) : 0),
        isLoading: false,
      })
    }

    fetch()
    window.addEventListener('calcmaster:refresh', fetch)
    return () => window.removeEventListener('calcmaster:refresh', fetch)
  }, [userId, goal])

  return state
}
