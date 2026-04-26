import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { CURRICULUM, type ModuleDefinition } from '@/constants/curriculum'
import { clampLessonCount, resolveLessonProgressStatus } from '@/lib/lesson-progress'

export interface CurrentModuleState {
  module:          ModuleDefinition | null
  progressPercent: number
  sessionsCount:   number
  status:          string
  isLoading:       boolean
}

export function useCurrentModule(userId: string | undefined): CurrentModuleState {
  const [state, setState] = useState<CurrentModuleState>({
    module: null, progressPercent: 0, sessionsCount: 0, status: 'available', isLoading: true,
  })

  useEffect(() => {
    if (!userId) { setState(s => ({ ...s, isLoading: false })); return }

    async function fetch() {
      // 1. Busca o módulo em progresso mais recente
      const { data: progressData } = await supabase
        .from('user_progress')
        .select('module_id, status, sessions_count')
        .eq('user_id', userId as string)
        .in('status', ['in_progress', 'completed'])
        .order('last_session_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      // 2. Se não há progresso, retorna o primeiro módulo livre do currículo
      if (!progressData?.module_id) {
        const firstFree = CURRICULUM.find(m => m.isFree) ?? null
        setState({ module: firstFree, progressPercent: 0, sessionsCount: 0, status: 'available', isLoading: false })
        return
      }

      // 3. Mapeia UUID → technique via tabela modules
      const { data: moduleRow } = await (supabase as any)
        .from('modules')
        .select('technique')
        .eq('id', progressData.module_id)
        .maybeSingle()

      const technique  = moduleRow?.technique as string | undefined
      const currModule = technique ? CURRICULUM.find(m => m.technique === technique) : null

      if (!currModule) {
        const firstFree = CURRICULUM.find(m => m.isFree) ?? null
        setState({ module: firstFree, progressPercent: 0, sessionsCount: 0, status: 'available', isLoading: false })
        return
      }

      const sessions = clampLessonCount((progressData.sessions_count as number) ?? 0, currModule.stageCount)
      const percent  = Math.min(100, currModule.stageCount > 0
        ? Math.round((sessions / currModule.stageCount) * 100)
        : 0
      )

      setState({
        module:          currModule,
        progressPercent: percent,
        sessionsCount:   sessions,
        status:          resolveLessonProgressStatus({
          rawStatus: progressData.status as string,
          sessionsCount: sessions,
          stageCount: currModule.stageCount,
        }),
        isLoading:       false,
      })
    }

    fetch()
    window.addEventListener('calcmaster:refresh', fetch)
    return () => window.removeEventListener('calcmaster:refresh', fetch)
  }, [userId])

  return state
}
