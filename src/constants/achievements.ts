// ============================================================
// CalcMaster - Catalogo de conquistas (espelho do seed SQL)
// ============================================================

import type { Achievement } from '@/types/gamification.types'

export const ACHIEVEMENTS_CATALOG: Omit<Achievement, 'id' | 'icon_url'>[] = [
  // Progresso geral
  {
    title: 'Primeira Faisca',
    description: 'Complete seu primeiro modulo concluido e inicie sua jornada no calculo mental.',
    category: 'completion',
    rule_type: 'lessons_complete',
    rule_value: 1,
    xp_reward: 100,
    is_active: true,
  },
  {
    title: 'Tres na Conta',
    description: 'Conclua 3 modulos. Ritmo inicial estabelecido.',
    category: 'completion',
    rule_type: 'lessons_complete',
    rule_value: 3,
    xp_reward: 120,
    is_active: true,
  },
  {
    title: 'Ritmo de Estudos',
    description: 'Conclua 10 modulos e mantenha constancia na pratica.',
    category: 'completion',
    rule_type: 'lessons_complete',
    rule_value: 10,
    xp_reward: 180,
    is_active: true,
  },
  {
    title: 'Mapa Aberto',
    description: 'Conclua 25 modulos e complete o percurso principal de conteudo.',
    category: 'completion',
    rule_type: 'lessons_complete',
    rule_value: 25,
    xp_reward: 350,
    is_active: true,
  },

  // Fases
  {
    title: 'Fase 1 Conquistada',
    description: 'Complete toda a Fase 1 - Fundacoes.',
    category: 'completion',
    rule_type: 'phase_complete',
    rule_value: 1,
    xp_reward: 250,
    is_active: true,
  },
  {
    title: 'Fase 2 Conquistada',
    description: 'Complete toda a Fase 2 - Expansao.',
    category: 'completion',
    rule_type: 'phase_complete',
    rule_value: 2,
    xp_reward: 300,
    is_active: true,
  },
  {
    title: 'Fase 3 Conquistada',
    description: 'Complete toda a Fase 3 - Integracao.',
    category: 'completion',
    rule_type: 'phase_complete',
    rule_value: 3,
    xp_reward: 350,
    is_active: true,
  },
  {
    title: 'Fase 4 Conquistada',
    description: 'Complete toda a Fase 4 - Dominio e finalize a trilha principal.',
    category: 'completion',
    rule_type: 'phase_complete',
    rule_value: 4,
    xp_reward: 500,
    is_active: true,
  },

  // Streak
  {
    title: 'Sequencia de 3',
    description: 'Mantenha um streak de 3 dias consecutivos de pratica.',
    category: 'streak',
    rule_type: 'streak_days',
    rule_value: 3,
    xp_reward: 100,
    is_active: true,
  },
  {
    title: 'Uma Semana Solida',
    description: '7 dias seguidos. Voce esta construindo um habito real.',
    category: 'streak',
    rule_type: 'streak_days',
    rule_value: 7,
    xp_reward: 200,
    is_active: true,
  },
  {
    title: 'Sem Descanso',
    description: '14 dias de pratica consecutiva. Sua mente esta ficando mais rapida.',
    category: 'streak',
    rule_type: 'streak_days',
    rule_value: 14,
    xp_reward: 350,
    is_active: true,
  },
  {
    title: 'Mes Completo',
    description: '30 dias ininterruptos. Poucos chegam aqui.',
    category: 'streak',
    rule_type: 'streak_days',
    rule_value: 30,
    xp_reward: 500,
    is_active: true,
  },
  {
    title: 'Constancia de Aco',
    description: '60 dias consecutivos. Disciplina em nivel avancado.',
    category: 'streak',
    rule_type: 'streak_days',
    rule_value: 60,
    xp_reward: 700,
    is_active: true,
  },

  // Tecnica
  {
    title: 'Mestre do x11',
    description: 'Domine sua primeira tecnica com status de maestria.',
    category: 'technique',
    rule_type: 'module_mastered',
    rule_value: 1,
    xp_reward: 150,
    is_active: true,
  },
  {
    title: 'Colecionador de Maestrias',
    description: 'Domine 3 tecnicas diferentes.',
    category: 'technique',
    rule_type: 'module_mastered',
    rule_value: 3,
    xp_reward: 260,
    is_active: true,
  },
  {
    title: 'Arsenal Dominado',
    description: 'Domine 10 tecnicas e amplie seu repertorio de calculo mental.',
    category: 'technique',
    rule_type: 'module_mastered',
    rule_value: 10,
    xp_reward: 420,
    is_active: true,
  },
  {
    title: 'Dois Sistemas',
    description: 'Avance em Trachtenberg e Matematica Vedica.',
    category: 'technique',
    rule_type: 'systems_started',
    rule_value: 2,
    xp_reward: 200,
    is_active: true,
  },

  // Speed
  {
    title: 'Velocista',
    description: 'Complete seu primeiro Speed Challenge.',
    category: 'speed',
    rule_type: 'speed_challenge_complete',
    rule_value: 1,
    xp_reward: 120,
    is_active: true,
  },
  {
    title: 'Turbo 10',
    description: 'Complete 10 sessoes de Speed Challenge.',
    category: 'speed',
    rule_type: 'speed_challenge_complete',
    rule_value: 10,
    xp_reward: 260,
    is_active: true,
  },
  {
    title: 'Recordista',
    description: 'Bata seu recorde pessoal em um Speed Challenge.',
    category: 'speed',
    rule_type: 'personal_best',
    rule_value: 1,
    xp_reward: 160,
    is_active: true,
  },

  // Simulados
  {
    title: 'Primeiro Simulado',
    description: 'Complete seu primeiro simulado de fase. O teste revela o que a pratica consolidou.',
    category: 'completion',
    rule_type: 'quiz_complete',
    rule_value: 1,
    xp_reward: 150,
    is_active: true,
  },
  {
    title: 'Relampago',
    description: 'Termine um simulado rapido o suficiente para ganhar o bonus de velocidade.',
    category: 'speed',
    rule_type: 'quiz_time_bonus',
    rule_value: 1,
    xp_reward: 200,
    is_active: true,
  },
  {
    title: 'Gabarito Perfeito',
    description: 'Acerte 100% das questoes em um simulado de fase. Sem margem de erro.',
    category: 'accuracy',
    rule_type: 'quiz_perfect',
    rule_value: 1,
    xp_reward: 300,
    is_active: true,
  },
  {
    title: 'Mestre dos Simulados',
    description: 'Passe em todos os 4 simulados de fase. Dominio completo da trilha.',
    category: 'completion',
    rule_type: 'quizzes_passed',
    rule_value: 4,
    xp_reward: 600,
    is_active: true,
  },

  // Acuracia
  {
    title: 'Perfeicao 5',
    description: 'Acumule 5 licoes com 100% de acerto.',
    category: 'accuracy',
    rule_type: 'perfect_lessons_streak',
    rule_value: 5,
    xp_reward: 250,
    is_active: true,
  },
  {
    title: 'Precisao Cirurgica',
    description: 'Acumule 15 licoes com 100% de acerto.',
    category: 'accuracy',
    rule_type: 'perfect_lessons_streak',
    rule_value: 15,
    xp_reward: 450,
    is_active: true,
  },

  // XP
  {
    title: 'Mil Pontos',
    description: 'Acumule 1.000 XP.',
    category: 'xp',
    rule_type: 'xp_total',
    rule_value: 1000,
    xp_reward: 200,
    is_active: true,
  },
  {
    title: 'Tres Mil XP',
    description: 'Acumule 3.000 XP.',
    category: 'xp',
    rule_type: 'xp_total',
    rule_value: 3000,
    xp_reward: 350,
    is_active: true,
  },
  {
    title: 'Oito Mil XP',
    description: 'Acumule 8.000 XP.',
    category: 'xp',
    rule_type: 'xp_total',
    rule_value: 8000,
    xp_reward: 600,
    is_active: true,
  },
  {
    title: 'Lenda em Formacao',
    description: 'Acumule 15.000 XP e alcance o patamar de elite.',
    category: 'xp',
    rule_type: 'xp_total',
    rule_value: 15000,
    xp_reward: 900,
    is_active: true,
  },
]

// Verifica se um usuario desbloqueou uma conquista dado o estado atual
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
    quizzesComplete: number
    quizPerfectCount: number
    quizTimeBonuses: number
    quizzesPassed: number
  }
): boolean {
  switch (ruleType) {
    case 'lessons_complete':         return userStats.lessonsComplete >= ruleValue
    case 'streak_days':              return userStats.streakDays >= ruleValue
    case 'module_mastered':          return userStats.moduleMastered >= ruleValue
    case 'systems_started':          return userStats.systemsStarted >= ruleValue
    case 'speed_challenge_complete': return userStats.speedChallenges >= ruleValue
    case 'personal_best':            return userStats.personalBests >= ruleValue
    case 'perfect_lessons_streak':   return userStats.perfectLessonsStreak >= ruleValue
    case 'xp_total':                 return userStats.xpTotal >= ruleValue
    case 'phase_complete':           return userStats.phasesComplete >= ruleValue
    case 'quiz_complete':            return userStats.quizzesComplete >= ruleValue
    case 'quiz_perfect':             return userStats.quizPerfectCount >= ruleValue
    case 'quiz_time_bonus':          return userStats.quizTimeBonuses >= ruleValue
    case 'quizzes_passed':           return userStats.quizzesPassed >= ruleValue
    default:                         return false
  }
}
