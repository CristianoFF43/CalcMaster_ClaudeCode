import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { getXPProgress } from '@/constants/xp-rules'

export interface XPState {
  total: number
  level: number
  levelTitle: string
  progressPercent: number
  xpInCurrentLevel: number
  xpNeededForNext: number
  isLoading: boolean
}

export function useXP(userId: string | undefined): XPState {
  const [state, setState] = useState<XPState>({
    total: 0, level: 1, levelTitle: 'Iniciante',
    progressPercent: 0, xpInCurrentLevel: 0, xpNeededForNext: 200,
    isLoading: true,
  })

  useEffect(() => {
    if (!userId) { setState(s => ({ ...s, isLoading: false })); return }

    function fetch() {
      supabase
        .from('profiles')
        .select('xp_total, level')
        .eq('id', userId as string)
        .single()
        .then(({ data }) => {
          if (!data) return
          const xpInfo = getXPProgress(data.xp_total)
          setState({
            total:            data.xp_total,
            level:            data.level,
            levelTitle:       xpInfo.current.title,
            progressPercent:  xpInfo.progressPercent,
            xpInCurrentLevel: xpInfo.xpInCurrentLevel,
            xpNeededForNext:  xpInfo.xpNeededForNext,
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
