// ============================================================
// CalcMaster — Algoritmo de Spaced Repetition (SM-2 adaptado)
// Intervalos base: 1 → 3 → 7 → 14 → 30 → 90 dias
// ============================================================

import { supabase } from '@/lib/supabase'

interface SpacedRepRow {
  interval_days: number
  ease_factor: number
  repetitions: number
}

export interface SRResult {
  nextInterval: number
  newEaseFactor: number
  newRepetitions: number
  nextReviewDate: Date
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

// Calcula próximo intervalo SM-2
export function calculateNextReview(
  accuracy: number,       // 0–100
  currentInterval: number,
  easeFactor: number,
  repetitions: number
): SRResult {
  // Mapeia acurácia para qualidade SM-2 (0–5)
  const q = accuracy >= 90 ? 5
          : accuracy >= 75 ? 4
          : accuracy >= 60 ? 3
          : accuracy >= 40 ? 2
          : 1

  if (q < 3) {
    // Não dominou — resetar
    return {
      nextInterval: 1,
      newEaseFactor: Math.max(1.3, easeFactor - 0.2),
      newRepetitions: 0,
      nextReviewDate: addDays(new Date(), 1),
    }
  }

  const newEF = Math.max(1.3,
    easeFactor + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)
  )

  // Intervalos progressivos
  const newInterval = repetitions === 0 ? 1
                    : repetitions === 1 ? 3
                    : repetitions === 2 ? 7
                    : repetitions === 3 ? 14
                    : repetitions === 4 ? 30
                    : Math.min(90, Math.round(currentInterval * newEF))

  return {
    nextInterval: newInterval,
    newEaseFactor: newEF,
    newRepetitions: repetitions + 1,
    nextReviewDate: addDays(new Date(), newInterval),
  }
}

// Busca módulos com revisão vencida para o usuário.
// Filtra registros órfãos (módulo apagado/despublicado/sem técnica)
// que gerariam alerta de revisão sem exercício carregável.
export async function getDueReviews(userId: string): Promise<Array<{
  moduleId: string
  nextReviewAt: string
  daysPastDue: number
  technique: string
}>> {
  const today = new Date().toISOString().split('T')[0]

  const { data: srRows } = await supabase
    .from('spaced_repetition')
    .select('module_id, next_review_at')
    .eq('user_id', userId)
    .lte('next_review_at', today)
    .order('next_review_at', { ascending: true })

  if (!srRows || srRows.length === 0) return []

  const moduleIds = (srRows as Array<{ module_id: string }>).map(r => r.module_id)
  const { data: modRows } = await supabase
    .from('modules')
    .select('id, technique, is_published')
    .in('id', moduleIds)

  const techByModule = new Map<string, string>()
  for (const m of (modRows ?? []) as Array<{ id: string; technique: string | null; is_published: boolean }>) {
    if (m.is_published && m.technique) techByModule.set(m.id, m.technique)
  }

  return (srRows as Array<{ module_id: string; next_review_at: string }>)
    .filter(r => techByModule.has(r.module_id))
    .map(row => {
      const due      = new Date(row.next_review_at)
      const now      = new Date()
      const diffDays = Math.floor((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24))

      return {
        moduleId:     row.module_id,
        nextReviewAt: row.next_review_at,
        daysPastDue:  Math.max(0, diffDays),
        technique:    techByModule.get(row.module_id) as string,
      }
    })
}

// Adia uma revisão que não pôde ser executada (ex.: gerador
// de exercício falhou) para evitar alerta fantasma.
export async function postponeReview(
  userId: string,
  moduleId: string,
  days = 7
): Promise<void> {
  const next = addDays(new Date(), days).toISOString().split('T')[0]
  const { error } = await supabase
    .from('spaced_repetition')
    .update({ next_review_at: next })
    .eq('user_id', userId)
    .eq('module_id', moduleId)
  if (error) console.error('[postponeReview] failed:', error)
}

// Atualiza o registro de spaced repetition após uma sessão
export async function updateSpacedRepetition(
  userId: string,
  moduleId: string,
  accuracy: number
): Promise<SRResult> {
  // Busca registro existente
  const { data: existingRaw } = await supabase
    .from('spaced_repetition')
    .select('*')
    .eq('user_id', userId)
    .eq('module_id', moduleId)
    .single()
  const existing = existingRaw as SpacedRepRow | null

  const result = calculateNextReview(
    accuracy,
    existing?.interval_days ?? 1,
    existing?.ease_factor   ?? 2.5,
    existing?.repetitions   ?? 0,
  )

  const nextReviewDate = result.nextReviewDate.toISOString().split('T')[0]

  const { error } = await supabase.from('spaced_repetition').upsert({
    user_id:        userId,
    module_id:      moduleId,
    interval_days:  result.nextInterval,
    ease_factor:    result.newEaseFactor,
    repetitions:    result.newRepetitions,
    next_review_at: nextReviewDate,
    last_accuracy:  accuracy,
  }, { onConflict: 'user_id,module_id' })
  if (error) console.error('[updateSpacedRepetition] upsert failed:', error)

  return result
}

// Inicializa spaced repetition para um módulo recém-completado
export async function initSpacedRepetition(
  userId: string,
  moduleId: string
): Promise<void> {
  const nextReview = addDays(new Date(), 1).toISOString().split('T')[0]

  // ignoreDuplicates: true → INSERT...ON CONFLICT DO NOTHING
  // Não sobrescreve registro existente que já tem progresso real
  await supabase.from('spaced_repetition').upsert({
    user_id:        userId,
    module_id:      moduleId,
    interval_days:  1,
    ease_factor:    2.5,
    repetitions:    0,
    next_review_at: nextReview,
    last_accuracy:  null,
  }, { onConflict: 'user_id,module_id', ignoreDuplicates: true })
}
