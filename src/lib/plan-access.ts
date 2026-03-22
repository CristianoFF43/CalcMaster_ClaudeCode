import { CURRICULUM } from '@/constants/curriculum'
import type { Plan } from '@/contexts/AuthContext'

export const PLAN_ORDER: Plan[] = ['started', 'pro', 'plus']

export function hasPlanAccess(userPlan: Plan, requiredPlan: Plan): boolean {
  return PLAN_ORDER.indexOf(userPlan) >= PLAN_ORDER.indexOf(requiredPlan)
}

export function getRequiredPlanForTechnique(technique: string): Plan {
  const idx = CURRICULUM.findIndex(m => m.technique === technique)
  if (idx < 0) return 'plus'
  const globalIdx = idx + 1
  if (globalIdx <= 5) return 'started'
  if (globalIdx <= 16) return 'pro'
  return 'plus'
}

