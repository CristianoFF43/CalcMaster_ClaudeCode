// ============================================================
// CalcMaster — Regras de XP
// ============================================================

export const XP_RULES = {
  lesson_complete:         20,
  module_complete:         50,
  perfect_score:           15,   // bônus adicional
  speed_challenge:         30,
  speed_personal_best:     20,   // bônus adicional
  review_complete:         25,
  streak_daily:            10,   // × multiplicador de streak
  achievement_unlock:     100,
  technique_pick_correct:  15,
  phase_quiz_complete:    100,   // base — escalonado externamente por accuracy%
  phase_quiz_time_bonus:   20,   // bônus por terminar com tempo sobrando
  weekly_winner_bonus:    200,   // creditado via RPC close_previous_week()
} as const

export type XPReason = keyof typeof XP_RULES

export function getStreakMultiplier(streakDays: number): number {
  if (streakDays >= 30) return 3
  if (streakDays >= 14) return 2
  if (streakDays >= 7)  return 1.5
  return 1
}

export const LEVELS = [
  { level: 1, xpRequired: 0,     title: 'Iniciante'    },
  { level: 2, xpRequired: 200,   title: 'Calculador'   },
  { level: 3, xpRequired: 500,   title: 'Veloz'        },
  { level: 4, xpRequired: 1000,  title: 'Estrategista' },
  { level: 5, xpRequired: 2000,  title: 'Expert'       },
  { level: 6, xpRequired: 4000,  title: 'Mestre'       },
  { level: 7, xpRequired: 8000,  title: 'Grão-Mestre'  },
  { level: 8, xpRequired: 15000, title: 'Lenda'        },
] as const

export function getLevelFromXP(xp: number): typeof LEVELS[number] {
  let current: typeof LEVELS[number] = LEVELS[0]
  for (const lvl of LEVELS) {
    if (xp >= lvl.xpRequired) current = lvl
    else break
  }
  return current
}

export function getNextLevel(currentLevel: number): typeof LEVELS[number] | null {
  return LEVELS.find(l => l.level === currentLevel + 1) ?? null
}

export function getXPProgress(xp: number): {
  current: typeof LEVELS[number]
  next: typeof LEVELS[number] | null
  progressPercent: number
  xpInCurrentLevel: number
  xpNeededForNext: number
} {
  const current = getLevelFromXP(xp)
  const next    = getNextLevel(current.level)

  if (!next) {
    return { current, next: null, progressPercent: 100, xpInCurrentLevel: xp - current.xpRequired, xpNeededForNext: 0 }
  }

  const xpInLevel  = xp - current.xpRequired
  const xpForNext  = next.xpRequired - current.xpRequired
  const percent    = Math.min(100, Math.round((xpInLevel / xpForNext) * 100))

  return { current, next, progressPercent: percent, xpInCurrentLevel: xpInLevel, xpNeededForNext: xpForNext - xpInLevel }
}
