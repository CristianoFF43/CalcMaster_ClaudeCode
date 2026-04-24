export type PlanTier = 'started' | 'pro' | 'plus'

export interface SubscriptionAccessFields {
  plan?: string | null
  subscription_status?: string | null
  subscription_started_at?: string | null
  subscription_expires_at?: string | null
}

const GRACE_PERIOD_MS = 7 * 86_400_000

export function isActiveSubscription(row: SubscriptionAccessFields, now = new Date()): boolean {
  if (row.subscription_status !== 'active') return false
  if (!row.subscription_expires_at) return false
  return new Date(row.subscription_expires_at) > now
}

export function hasPlusGracePeriodPassed(row: SubscriptionAccessFields, now = new Date()): boolean {
  if (!row.subscription_started_at) return false
  return now.getTime() - new Date(row.subscription_started_at).getTime() >= GRACE_PERIOD_MS
}

export function resolveEffectivePlan(row: SubscriptionAccessFields, now = new Date()): PlanTier {
  const rawPlan = row.plan === 'pro' || row.plan === 'plus' || row.plan === 'started'
    ? row.plan
    : 'started'

  if (!isActiveSubscription(row, now)) return rawPlan
  return hasPlusGracePeriodPassed(row, now) ? 'plus' : 'pro'
}

export function hasPaidSubscriptionAccess(row: SubscriptionAccessFields, now = new Date()): boolean {
  return isActiveSubscription(row, now)
}
