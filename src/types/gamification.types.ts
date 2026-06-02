export interface Level {
  level: number
  xpRequired: number
  title: string
}

export interface Achievement {
  id: string
  title: string
  description: string
  icon_url: string | null
  category: 'streak' | 'xp' | 'speed' | 'accuracy' | 'completion' | 'special' | 'technique'
  rule_type: string
  rule_value: number
  xp_reward: number
  is_active: boolean
}

export interface UserAchievement {
  achievement_id: string
  unlocked_at: string
  achievement: Achievement
}

export interface XPTransaction {
  amount: number
  reason: string
  created_at: string
}

export interface MasteryCriteria {
  accuracy_threshold: number  // 90 = ≥90%
  speed_threshold: number     // 1.5 = ≤1.5× tempo alvo
  min_sessions: number        // 3 sessões separadas
  retention_gap_days: number  // 7 dias sem praticar
  mixed_session_accuracy: number // 80 = ≥80%
}

export interface StreakInfo {
  current: number
  max: number
  multiplier: number
  freezesAvailable: number
}

export interface XPGainEvent {
  amount: number
  reason: string
  bonusAmount?: number
  bonusReason?: string
  newXP?: number
  newLevel?: number
  leveledUp?: boolean
}
