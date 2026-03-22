// ============================================================
// CalcMaster — Catálogo de conquistas (espelho do seed SQL)
// ============================================================

import type { Achievement } from '@/types/gamification.types'

export const ACHIEVEMENTS_CATALOG: Omit<Achievement, 'id' | 'icon_url'>[] = [
  {
    title: 'Primeira Faísca',
    description: 'Complete sua primeira lição e dê o primeiro passo para calcular mais rápido que uma calculadora.',
    category: 'completion',
    rule_type: 'lessons_complete',
    rule_value: 1,
    xp_reward: 100,
    is_active: true,
  },
  {
    title: 'Sequência de 3',
    description: 'Mantenha um streak de 3 dias consecutivos de prática.',
    category: 'streak',
    rule_type: 'streak_days',
    rule_value: 3,
    xp_reward: 100,
    is_active: true,
  },
  {
    title: 'Uma Semana Sólida',
    description: '7 dias seguidos. Você está construindo um hábito real.',
    category: 'streak',
    rule_type: 'streak_days',
    rule_value: 7,
    xp_reward: 200,
    is_active: true,
  },
  {
    title: 'Sem Descanso',
    description: '14 dias de prática consecutiva. Sua mente está ficando mais rápida.',
    category: 'streak',
    rule_type: 'streak_days',
    rule_value: 14,
    xp_reward: 350,
    is_active: true,
  },
  {
    title: 'Mês Completo',
    description: '30 dias ininterruptos. Poucos chegam aqui. Você é diferente.',
    category: 'streak',
    rule_type: 'streak_days',
    rule_value: 30,
    xp_reward: 500,
    is_active: true,
  },
  {
    title: 'Mestre do ×11',
    description: 'Domine completamente a multiplicação por 11, incluindo todos os casos com carry.',
    category: 'technique',
    rule_type: 'module_mastered',
    rule_value: 1,
    xp_reward: 150,
    is_active: true,
  },
  {
    title: 'Dois Sistemas',
    description: 'Inicie módulos em Trachtenberg e Matemática Védica. Você está integrando dois mundos.',
    category: 'technique',
    rule_type: 'systems_started',
    rule_value: 2,
    xp_reward: 200,
    is_active: true,
  },
  {
    title: 'Velocista',
    description: 'Complete seu primeiro Speed Challenge. O relógio começou a correr.',
    category: 'speed',
    rule_type: 'speed_challenge_complete',
    rule_value: 1,
    xp_reward: 100,
    is_active: true,
  },
  {
    title: 'Recorde Pessoal',
    description: 'Bata seu próprio recorde em um Speed Challenge. Você é sua maior competição.',
    category: 'speed',
    rule_type: 'personal_best',
    rule_value: 1,
    xp_reward: 150,
    is_active: true,
  },
  {
    title: 'Perfeição',
    description: 'Acerte 100% em 5 lições consecutivas. Sem erros, sem desculpas.',
    category: 'accuracy',
    rule_type: 'perfect_lessons_streak',
    rule_value: 5,
    xp_reward: 250,
    is_active: true,
  },
  {
    title: 'Mil Pontos',
    description: 'Acumule 1.000 XP. Você está no caminho para a maestria.',
    category: 'xp',
    rule_type: 'xp_total',
    rule_value: 1000,
    xp_reward: 200,
    is_active: true,
  },
  {
    title: 'Fase 1 Conquistada',
    description: 'Complete toda a Fase 1 — Fundações. Você domina os conceitos base de dois sistemas de cálculo mental.',
    category: 'completion',
    rule_type: 'phase_complete',
    rule_value: 1,
    xp_reward: 300,
    is_active: true,
  },
]

// Verifica se um usuário desbloqueou uma conquista dado o estado atual
export function checkAchievementUnlock(
  ruleType: string,
  ruleValue: number,
  userStats: {
    lessonsComplete: number
    streakDays: number
    moduleMastered: number
    systemsStarted: number
    speedChallenges: number
    personalBests: number
    perfectLessonsStreak: number
    xpTotal: number
    phasesComplete: number
  }
): boolean {
  switch (ruleType) {
    case 'lessons_complete':       return userStats.lessonsComplete >= ruleValue
    case 'streak_days':            return userStats.streakDays >= ruleValue
    case 'module_mastered':        return userStats.moduleMastered >= ruleValue
    case 'systems_started':        return userStats.systemsStarted >= ruleValue
    case 'speed_challenge_complete': return userStats.speedChallenges >= ruleValue
    case 'personal_best':          return userStats.personalBests >= ruleValue
    case 'perfect_lessons_streak': return userStats.perfectLessonsStreak >= ruleValue
    case 'xp_total':               return userStats.xpTotal >= ruleValue
    case 'phase_complete':         return userStats.phasesComplete >= ruleValue
    default:                       return false
  }
}
