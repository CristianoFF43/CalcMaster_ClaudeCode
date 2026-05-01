// ============================================================
// CalcMaster — Lógica de Gamificação
// XP, streak, conquistas, níveis — toda lógica aqui, UI separada
// ============================================================

import { supabase } from '@/lib/supabase'
import { XP_RULES, getStreakMultiplier, getLevelFromXP } from '@/constants/xp-rules'
import { checkAchievementUnlock } from '@/constants/achievements'
import { initSpacedRepetition } from '@/lib/spaced-rep'
import { parseLessonOrder } from '@/lib/lesson-progress'
import type { XPGainEvent } from '@/types/gamification.types'

interface AchievementRow {
  id: string
  rule_type: string
  rule_value: number
}

interface ModuleRow {
  id: string
  phase: number
  system: string
}

interface ProgressRow {
  status: string
  module_id: string | null
}

interface XPReasonRow {
  reason: string
}

interface MasteryCheckRow {
  accuracy: number | null
  is_mixed_session: boolean
  created_at: string
}

interface QuizMasteryRow {
  module_id: string
  accuracy: number | null
  passed: boolean
}

// ─── XP ─────────────────────────────────────────────────────

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
function safeUuidRef(referenceId: string | undefined): string | null {
  if (!referenceId) return null
  return UUID_RE.test(referenceId) ? referenceId : null
}

export async function awardXP(
  userId: string,
  reason: keyof typeof XP_RULES,
  referenceId?: string,
  bonusReason?: keyof typeof XP_RULES
): Promise<XPGainEvent> {
  const baseAmount = XP_RULES[reason]
  const bonusAmount = bonusReason ? XP_RULES[bonusReason] : 0

  // Verifica streak para multiplicador. Se o profile não puder ser lido
  // (RLS, rede, etc.) abortamos — caso contrário usaríamos xp_total=0
  // como base e o UPDATE seguinte sobrescreveria todo XP acumulado.
  const { data: profile, error: profErr } = await supabase
    .from('profiles')
    .select('xp_total, level, streak_current')
    .eq('id', userId)
    .single()

  if (profErr || !profile) {
    console.error('[awardXP] profile fetch failed; abort to avoid XP wipe:', profErr)
    return { amount: 0, reason, bonusAmount: undefined, bonusReason }
  }

  const multiplier = reason === 'streak_daily'
    ? getStreakMultiplier(profile.streak_current ?? 0)
    : 1

  const finalBaseAmount = Math.round(baseAmount * multiplier)
  const finalBonusAmount = bonusReason
    ? Math.round(bonusAmount * multiplier)
    : 0
  const finalAmount = finalBaseAmount + finalBonusAmount

  // reference_id é UUID na tabela; só passa se realmente for UUID,
  // caso contrário o INSERT falha e a contagem de conquistas
  // (que filtra xp_transactions por reason) fica errada.
  const safeRef = safeUuidRef(referenceId)

  const { error: insErr } = await (supabase as any).from('xp_transactions').insert({
    user_id: userId,
    amount: finalBaseAmount,
    reason,
    reference_id: safeRef,
  })
  if (insErr) console.error('[awardXP] xp_transactions insert failed:', insErr, { reason, userId })

  if (bonusReason && finalBonusAmount > 0) {
    const { error: bonusErr } = await (supabase as any).from('xp_transactions').insert({
      user_id: userId,
      amount: finalBonusAmount,
      reason: bonusReason,
      reference_id: safeRef,
    })
    if (bonusErr) console.error('[awardXP] bonus xp_transactions insert failed:', bonusErr, { bonusReason })
  }

  const newXP    = (profile.xp_total ?? 0) + finalAmount
  const newLevel = getLevelFromXP(newXP).level

  const { error: updErr } = await supabase
    .from('profiles')
    .update({ xp_total: newXP, level: newLevel })
    .eq('id', userId)
  if (updErr) console.error('[awardXP] profile update failed:', updErr)

  return {
    amount: finalAmount,
    reason,
    bonusAmount: finalBonusAmount > 0 ? finalBonusAmount : undefined,
    bonusReason,
  }
}

// ─── Streak ─────────────────────────────────────────────────

export async function updateStreak(userId: string): Promise<{
  streakCurrent: number
  streakMax: number
  wasExtended: boolean
  wasBroken: boolean
}> {
  const { data: profile } = await supabase
    .from('profiles')
    .select('streak_current, streak_max, last_activity_date, streak_freeze_count')
    .eq('id', userId)
    .single()

  if (!profile) throw new Error('Profile não encontrado')

  const today      = new Date().toISOString().split('T')[0]
  const lastDate   = profile.last_activity_date
  const yesterday  = new Date(Date.now() - 86400000).toISOString().split('T')[0]

  let streakCurrent = profile.streak_current
  let streakMax     = profile.streak_max
  let wasExtended   = false
  let wasBroken     = false

  if (lastDate === today) {
    // Já praticou hoje — sem mudança
    return { streakCurrent, streakMax, wasExtended: false, wasBroken: false }
  }

  if (lastDate === yesterday) {
    // Praticou ontem — estende streak
    streakCurrent += 1
    wasExtended = true
  } else if (lastDate === null) {
    // Primeiro acesso
    streakCurrent = 1
    wasExtended = true
  } else {
    // Verificar streak freeze
    if (profile.streak_freeze_count > 0) {
      // Usa um freeze — preserva streak
      streakCurrent += 1
      wasExtended = true
      await supabase
        .from('profiles')
        .update({ streak_freeze_count: profile.streak_freeze_count - 1 })
        .eq('id', userId)
    } else {
      // Streak quebrado
      streakCurrent = 1
      wasBroken = true
    }
  }

  streakMax = Math.max(streakMax, streakCurrent)

  await supabase
    .from('profiles')
    .update({
      streak_current: streakCurrent,
      streak_max: streakMax,
      last_activity_date: today,
    })
    .eq('id', userId)

  return { streakCurrent, streakMax, wasExtended, wasBroken }
}

// ─── Conquistas ─────────────────────────────────────────────

export async function checkAndUnlockAchievements(userId: string): Promise<string[]> {
  // Busca conquistas disponíveis e já desbloqueadas
  const [achievementsRes, unlockedRes, profileRes, progressRes, modulesRes, xpRes, quizRes] = await Promise.all([
    supabase.from('achievements').select('*').eq('is_active', true),
    supabase.from('user_achievements').select('achievement_id').eq('user_id', userId),
    supabase.from('profiles').select('xp_total, streak_current').eq('id', userId).single(),
    supabase.from('user_progress').select('status, module_id').eq('user_id', userId),
    supabase.from('modules').select('id, phase, system').eq('is_published', true),
    (supabase as any)
      .from('xp_transactions')
      .select('reason')
      .eq('user_id', userId)
      .in('reason', ['speed_challenge', 'speed_personal_best', 'perfect_score', 'phase_quiz_complete', 'phase_quiz_time_bonus']),
    supabase
      .from('mastery_checks')
      .select('module_id, accuracy, passed')
      .eq('user_id', userId)
      .in('module_id', ['phase1_quiz', 'phase2_quiz', 'phase3_quiz', 'phase4_quiz']),
  ])

  const achievements    = (achievementsRes.data ?? []) as AchievementRow[]
  const unlocked        = new Set((unlockedRes.data ?? []).map(u => u.achievement_id))
  const profile         = profileRes.data
  const progress        = (progressRes.data ?? []) as ProgressRow[]
  const modules         = (modulesRes.data ?? []) as ModuleRow[]
  const xpRows          = (xpRes.data ?? []) as XPReasonRow[]
  const quizRows        = (quizRes.data ?? []) as QuizMasteryRow[]

  const moduleById = new Map(modules.map(m => [m.id, m]))
  const completedModuleIds = new Set<string>()
  const masteredModuleIds = new Set<string>()
  const startedSystems = new Set<string>()

  for (const p of progress) {
    if (!p.module_id) continue
    const mod = moduleById.get(p.module_id)
    if (!mod) continue

    if (p.status === 'completed' || p.status === 'mastered') {
      completedModuleIds.add(p.module_id)
    }
    if (p.status === 'mastered') {
      masteredModuleIds.add(p.module_id)
    }
    if (p.status === 'in_progress' || p.status === 'completed' || p.status === 'mastered') {
      startedSystems.add(mod.system)
    }
  }

  let phasesComplete = 0
  for (const phase of [1, 2, 3, 4] as const) {
    const phaseModules = modules.filter(m => m.phase === phase)
    if (phaseModules.length === 0) continue
    if (phaseModules.every(m => completedModuleIds.has(m.id))) {
      phasesComplete += 1
    }
  }

  const speedChallenges  = xpRows.filter(r => r.reason === 'speed_challenge').length
  const personalBests    = xpRows.filter(r => r.reason === 'speed_personal_best').length
  const perfectLessons   = xpRows.filter(r => r.reason === 'perfect_score').length
  const quizzesComplete  = xpRows.filter(r => r.reason === 'phase_quiz_complete').length
  const quizTimeBonuses  = xpRows.filter(r => r.reason === 'phase_quiz_time_bonus').length
  const quizPerfectCount = quizRows.filter(r => (r.accuracy ?? 0) >= 100).length
  const quizzesPassed    = quizRows.filter(r => r.passed).length

  const userStats = {
    lessonsComplete:      completedModuleIds.size,
    streakDays:           profile?.streak_current ?? 0,
    moduleMastered:       masteredModuleIds.size,
    systemsStarted:       startedSystems.size,
    speedChallenges,
    personalBests,
    perfectLessonsStreak: perfectLessons,
    xpTotal:              profile?.xp_total ?? 0,
    phasesComplete,
    quizzesComplete,
    quizPerfectCount,
    quizTimeBonuses,
    quizzesPassed,
  }

  const newlyUnlocked: string[] = []

  for (const ach of achievements) {
    if (unlocked.has(ach.id)) continue

    if (checkAchievementUnlock(ach.rule_type, ach.rule_value, userStats)) {
      // Desbloqueia
      const { error } = await supabase.from('user_achievements').insert({
        user_id: userId,
        achievement_id: ach.id,
      })

      if (!error) {
        newlyUnlocked.push(ach.id)
        // Concede XP pela conquista
        await awardXP(userId, 'achievement_unlock', ach.id)
      }
    }
  }

  return newlyUnlocked
}

// ─── Maestria ───────────────────────────────────────────────

export interface MasteryStatus {
  accuracy: number
  sessions: number
  hasMixedSession: boolean
  retentionGapOk: boolean
  isPassed: boolean
}

export async function checkMastery(
  userId: string,
  moduleId: string
): Promise<MasteryStatus> {
  const { data: checksRaw } = await supabase
    .from('mastery_checks')
    .select('*')
    .eq('user_id', userId)
    .eq('module_id', moduleId)
    .order('created_at', { ascending: false })
    .limit(10)
  const checks = (checksRaw ?? []) as MasteryCheckRow[]

  if (checks.length === 0) {
    return { accuracy: 0, sessions: 0, hasMixedSession: false, retentionGapOk: false, isPassed: false }
  }

  const recentAccuracies = checks.slice(0, 5).map(c => c.accuracy ?? 0)
  const avgAccuracy      = recentAccuracies.reduce((a, b) => a + b, 0) / recentAccuracies.length
  const sessions         = checks.length
  const hasMixedSession  = checks.some(c => c.is_mixed_session)

  // Verifica gap de retenção (7 dias)
  const oldestCheck    = checks[checks.length - 1]
  const newestCheck    = checks[0]
  const gapMs          = new Date(newestCheck.created_at).getTime() - new Date(oldestCheck.created_at).getTime()
  const retentionGapOk = gapMs >= 7 * 24 * 60 * 60 * 1000

  // Todos os 5 critérios
  const isPassed = (
    avgAccuracy >= 90 &&
    sessions >= 3 &&
    hasMixedSession &&
    retentionGapOk
  )

  return { accuracy: avgAccuracy, sessions, hasMixedSession, retentionGapOk, isPassed }
}

// ─── Progresso de Lição ─────────────────────────────────────

// Valida se string é UUID v4
function isUUID(str: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str)
}

export async function completeLessonProgress(
  userId: string,
  lessonId: string,
  moduleId: string,
  accuracy: number,
  timeSeconds?: number,
  totalLessons = 1
): Promise<{ xpGained: number; newAchievements: string[]; error?: string }> {

  // Rejeita moduleId inválido (string de técnica em vez de UUID)
  if (!isUUID(moduleId)) {
    console.error('[completeLessonProgress] moduleId inválido (não é UUID):', moduleId)
    return { xpGained: 0, newAchievements: [], error: 'module_not_found' }
  }

  const now          = new Date().toISOString()

  // Busca registros existentes (evita maybeSingle para não quebrar com duplicatas antigas)
  const { data: existingRows, error: selErr } = await (supabase as any)
    .from('user_progress')
    .select('id, sessions_count, accuracy, best_time, status')
    .eq('user_id', userId)
    .eq('module_id', moduleId)
    .order('last_session_at', { ascending: false, nullsFirst: false })

  if (selErr) {
    console.error('[completeLessonProgress] select error:', selErr)
    return { xpGained: 0, newAchievements: [], error: 'progress_select_failed' }
  }

  const rows = (existingRows ?? []) as Array<{
    id: string
    sessions_count: number | null
    accuracy: number | null
    best_time: number | null
    status: string | null
  }>
  const existing = rows[0] ?? null
  const maxSessions = rows.reduce((acc, r) => Math.max(acc, r.sessions_count ?? 0), 0)
  const lessonOrder = parseLessonOrder(lessonId)
  const stageCount = Math.max(totalLessons, 1)
  const nextSessionsFromLesson = lessonOrder == null ? 1 : lessonOrder + 1
  const sessions = Math.max(maxSessions, nextSessionsFromLesson)

  const existingStatus = existing?.status ?? null
  const newStatus = existingStatus === 'mastered'
    ? 'mastered'
    : sessions >= stageCount
      ? 'completed'
      : 'in_progress'

  const maxAccuracy = rows.reduce((acc, r) => Math.max(acc, r.accuracy ?? 0), 0)
  const currentBestTime = rows.reduce<number | null>((acc, r) => {
    if (r.best_time == null) return acc
    if (acc == null) return r.best_time
    return Math.min(acc, r.best_time)
  }, null)

  const bestAccuracy = Math.max(maxAccuracy, accuracy)
  const bestTime = timeSeconds == null
    ? currentBestTime
    : (currentBestTime == null ? timeSeconds : Math.min(currentBestTime, timeSeconds))

  if (existing) {
    const { error: updErr } = await (supabase as any).from('user_progress').update({
      status:          newStatus,
      lesson_id:       lessonId,
      accuracy:        bestAccuracy,
      sessions_count:  sessions,
      best_time:       bestTime,
      last_session_at: now,
      completed_at:    newStatus === 'completed' || newStatus === 'mastered' ? now : null,
    })
      .eq('user_id', userId)
      .eq('module_id', moduleId)

    if (updErr) {
      console.error('[completeLessonProgress] update error:', updErr)
      return { xpGained: 0, newAchievements: [], error: 'progress_update_failed' }
    }
  } else {
    const { error: insErr } = await (supabase as any).from('user_progress').insert({
      user_id:         userId,
      module_id:       moduleId,
      lesson_id:       lessonId,
      status:          newStatus,
      accuracy,
      sessions_count:  sessions,
      best_time:       bestTime,
      last_session_at: now,
      completed_at:    newStatus === 'completed' || newStatus === 'mastered' ? now : null,
    })
    if (insErr) {
      console.error('[completeLessonProgress] insert error:', insErr)
      return { xpGained: 0, newAchievements: [], error: 'progress_insert_failed' }
    }
  }

  // Ao concluir um módulo, garante inicialização da revisão espaçada.
  // Usa upsert internamente, então é seguro chamar em repetições.
  if (newStatus === 'completed' || newStatus === 'mastered') {
    try {
      await initSpacedRepetition(userId, moduleId)
    } catch (srErr) {
      console.error('[completeLessonProgress] spaced_repetition init error:', srErr)
    }
  }

  // XP base da lição — só concede em avanço real:
  //  - primeira vez que se completa esta etapa do módulo (sessions > maxSessions anterior)
  //  - e o módulo ainda não estava finalizado (evita farm de XP em repetições)
  const advancedStage = sessions > maxSessions
  const wasAlreadyDone = existingStatus === 'completed' || existingStatus === 'mastered'
  const shouldAwardXP = advancedStage && !wasAlreadyDone

  const xpEvent = shouldAwardXP
    ? await awardXP(userId, 'lesson_complete', moduleId,
        accuracy === 100 ? 'perfect_score' : undefined
      )
    : { amount: 0, reason: 'lesson_complete' as const, bonusAmount: undefined, bonusReason: undefined }

  // Atualiza streak
  await updateStreak(userId)

  // Verifica conquistas
  const newAchievements = await checkAndUnlockAchievements(userId)

  // Notifica os hooks para re-buscar dados atualizados
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('calcmaster:refresh'))
  }

  return { xpGained: xpEvent.amount, newAchievements }
}
