export type PlanTier = 'started' | 'pro' | 'plus'

export interface SubscriptionAccessFields {
  plan?: string | null
  subscription_status?: string | null
  subscription_plan?: string | null
  subscription_started_at?: string | null
  subscription_expires_at?: string | null
  cakto_last_offer_id?: string | null
}

const GRACE_PERIOD_MS = 7 * 86_400_000

function hasFutureExpiry(iso: string | null | undefined, now: Date): boolean {
  if (!iso) return false
  return new Date(iso) > now
}

export function hasManagedSubscription(row: SubscriptionAccessFields): boolean {
  return row.subscription_status === 'active'
    || row.subscription_status === 'cancelled'
    || row.subscription_status === 'expired'
    || !!row.subscription_plan
    || !!row.subscription_started_at
    || !!row.subscription_expires_at
    || !!row.cakto_last_offer_id
}

export function isActiveSubscription(row: SubscriptionAccessFields, now = new Date()): boolean {
  return row.subscription_status === 'active'
    && hasFutureExpiry(row.subscription_expires_at, now)
}

export function hasPaidSubscriptionAccess(row: SubscriptionAccessFields, now = new Date()): boolean {
  const status = row.subscription_status
  if (status !== 'active' && status !== 'cancelled') return false
  return hasFutureExpiry(row.subscription_expires_at, now)
}

export function shouldDowngradeManagedPlan(row: SubscriptionAccessFields, now = new Date()): boolean {
  if (!hasManagedSubscription(row)) return false
  if (row.subscription_status === 'active') return false
  if (row.subscription_status === 'cancelled') {
    return !hasFutureExpiry(row.subscription_expires_at, now)
  }
  return true
}

export function hasPlusGracePeriodPassed(row: SubscriptionAccessFields, now = new Date()): boolean {
  if (!row.subscription_started_at) return false
  return now.getTime() - new Date(row.subscription_started_at).getTime() >= GRACE_PERIOD_MS
}

export function resolveEffectivePlan(row: SubscriptionAccessFields, now = new Date()): PlanTier {
  const rawPlan = row.plan === 'pro' || row.plan === 'plus' || row.plan === 'started'
    ? row.plan
    : 'started'

  if (hasPaidSubscriptionAccess(row, now)) {
    return hasPlusGracePeriodPassed(row, now) ? 'plus' : 'pro'
  }

  if (shouldDowngradeManagedPlan(row, now)) return 'started'
  return rawPlan
}
