import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import type { Plan } from '@/contexts/AuthContext'
import { getRequiredPlanForTechnique, hasPlanAccess } from '@/lib/plan-access'
import { getStageCountForTechnique, resolveLessonProgressStatus } from '@/lib/lesson-progress'

export interface ModuleProgress {
  moduleId: string   // technique string (ex: 'x11'), não UUID
  status: 'locked' | 'available' | 'in_progress' | 'completed' | 'mastered'
  accuracy: number
  sessionsCount: number
}

export function useProgress(userId: string | undefined, userPlan: Plan = 'started', isAdmin = false) {
  const [progress, setProgress] = useState<ModuleProgress[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!userId) { setIsLoading(false); return }

    const uid: string = userId  // garante string para o TypeScript dentro do async

    async function load() {
      // 1. Busca mapeamento UUID → technique
      const { data: modules } = await (supabase as any)
        .from('modules')
        .select('id, technique')

      const uuidToTechnique: Record<string, string> = {}
      for (const m of (modules ?? [])) {
        uuidToTechnique[m.id] = m.technique
      }

      // 2. Busca progresso do usuário
      const { data } = await supabase
        .from('user_progress')
        .select('module_id, status, accuracy, sessions_count')
        .eq('user_id', uid)
        .not('module_id', 'is', null)

      const normalized = new Map<string, ModuleProgress>()
      for (const r of (data ?? [])) {
          const mid = (r.module_id as string | null) ?? ''
          const technique = uuidToTechnique[mid] ?? mid
          const candidate: ModuleProgress = {
            moduleId:      technique,
            status:        resolveLessonProgressStatus({
              rawStatus: r.status,
              sessionsCount: r.sessions_count,
              stageCount: getStageCountForTechnique(technique),
            }),
            accuracy:      r.accuracy ?? 0,
            sessionsCount: r.sessions_count ?? 0,
          }
          const existing = normalized.get(technique)
          if (!existing || candidate.sessionsCount >= existing.sessionsCount) {
            normalized.set(technique, candidate)
          }
      }

      setProgress(Array.from(normalized.values()))
      setIsLoading(false)
    }

    load()
    window.addEventListener('calcmaster:refresh', load)
    return () => window.removeEventListener('calcmaster:refresh', load)
  }, [userId])

  const getModuleStatus = (technique: string): ModuleProgress['status'] => {
    if (isAdmin) return 'available'

    const found = progress.find(p => p.moduleId === technique)
    if (found) return found.status

    const required = getRequiredPlanForTechnique(technique)
    return hasPlanAccess(userPlan, required) ? 'available' : 'locked'
  }

  const getModuleSessions = (technique: string): number => {
    return progress.find(p => p.moduleId === technique)?.sessionsCount ?? 0
  }

  return { progress, isLoading, getModuleStatus, getModuleSessions }
}
