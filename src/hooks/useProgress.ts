import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { CURRICULUM } from '@/constants/curriculum'

export interface ModuleProgress {
  moduleId: string   // technique string (ex: 'x11'), não UUID
  status: 'locked' | 'available' | 'in_progress' | 'completed' | 'mastered'
  accuracy: number
  sessionsCount: number
}

export function useProgress(userId: string | undefined) {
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

      setProgress(
        (data ?? []).map(r => {
          const mid = (r.module_id as string | null) ?? ''
          return {
            moduleId:      uuidToTechnique[mid] ?? mid,
            status:        r.status as ModuleProgress['status'],
            accuracy:      r.accuracy ?? 0,
            sessionsCount: r.sessions_count ?? 0,
          }
        })
      )
      setIsLoading(false)
    }

    load()
    window.addEventListener('calcmaster:refresh', load)
    return () => window.removeEventListener('calcmaster:refresh', load)
  }, [userId])

  const getModuleStatus = (technique: string): ModuleProgress['status'] => {
    const found = progress.find(p => p.moduleId === technique)
    if (found) return found.status
    // Sem entrada no banco: módulos gratuitos ficam disponíveis por padrão
    const def = CURRICULUM.find(m => m.technique === technique)
    return def?.isFree ? 'available' : 'locked'
  }

  return { progress, isLoading, getModuleStatus }
}
