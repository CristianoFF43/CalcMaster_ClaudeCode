import { CURRICULUM } from '@/constants/curriculum'

export type LessonProgressStatus = 'locked' | 'available' | 'in_progress' | 'completed' | 'mastered'

export function getStageCountForTechnique(technique: string): number {
  return CURRICULUM.find(module => module.technique === technique)?.stageCount ?? 1
}

export function clampLessonCount(sessionsCount: number, stageCount: number): number {
  return Math.max(0, Math.min(sessionsCount, Math.max(stageCount, 1)))
}

export function getNextLessonIndex(sessionsCount: number, stageCount: number): number {
  return Math.max(0, Math.min(clampLessonCount(sessionsCount, stageCount), Math.max(stageCount - 1, 0)))
}

export function parseLessonOrder(lessonId: string | null | undefined): number | null {
  if (!lessonId) return null

  const explicitMatch = lessonId.match(/(?:^|_)lesson_(\d+)$/i)
  if (explicitMatch) return Number.parseInt(explicitMatch[1], 10)

  if (/^\d+$/.test(lessonId)) return Number.parseInt(lessonId, 10)
  return null
}

export function resolveLessonProgressStatus(params: {
  rawStatus?: string | null
  sessionsCount?: number | null
  stageCount: number
}): LessonProgressStatus {
  const { rawStatus, sessionsCount = 0, stageCount } = params
  const safeSessions = clampLessonCount(sessionsCount ?? 0, stageCount)

  if (rawStatus === 'mastered') return 'mastered'
  if (safeSessions >= Math.max(stageCount, 1) && safeSessions > 0) return 'completed'
  if (safeSessions > 0 || rawStatus === 'in_progress') return 'in_progress'

  if (rawStatus === 'completed') {
    return stageCount <= 1 ? 'completed' : 'in_progress'
  }

  if (rawStatus === 'locked' || rawStatus === 'available') return rawStatus
  return 'available'
}
