import { describe, expect, it } from 'vitest'
import {
  hasManagedSubscription,
  hasPaidSubscriptionAccess,
  resolveEffectivePlan,
  shouldDowngradeManagedPlan,
} from '@/lib/subscription-access'

describe('subscription-access', () => {
  const now = new Date('2026-04-25T12:00:00.000Z')

  it('keeps cancelled subscriptions on paid access until expiry', () => {
    const row = {
      plan: 'pro',
      subscription_status: 'cancelled',
      subscription_expires_at: '2026-04-30T12:00:00.000Z',
      subscription_started_at: '2026-04-20T12:00:00.000Z',
    }

    expect(hasPaidSubscriptionAccess(row, now)).toBe(true)
    expect(resolveEffectivePlan(row, now)).toBe('pro')
    expect(shouldDowngradeManagedPlan(row, now)).toBe(false)
  })

  it('downgrades cancelled subscriptions after expiry', () => {
    const row = {
      plan: 'pro',
      subscription_status: 'cancelled',
      subscription_expires_at: '2026-04-20T12:00:00.000Z',
      subscription_started_at: '2026-04-01T12:00:00.000Z',
    }

    expect(hasPaidSubscriptionAccess(row, now)).toBe(false)
    expect(resolveEffectivePlan(row, now)).toBe('started')
    expect(shouldDowngradeManagedPlan(row, now)).toBe(true)
  })

  it('downgrades expired managed subscriptions immediately', () => {
    const row = {
      plan: 'plus',
      subscription_status: 'expired',
      subscription_expires_at: '2026-04-10T12:00:00.000Z',
      subscription_started_at: '2026-04-01T12:00:00.000Z',
      subscription_plan: 'annual',
    }

    expect(hasManagedSubscription(row)).toBe(true)
    expect(resolveEffectivePlan(row, now)).toBe('started')
  })

  it('preserves manual plans with no managed subscription fields', () => {
    const row = {
      plan: 'plus',
      subscription_status: 'free',
      subscription_expires_at: null,
      subscription_started_at: null,
      subscription_plan: null,
      cakto_last_offer_id: null,
    }

    expect(hasManagedSubscription(row)).toBe(false)
    expect(resolveEffectivePlan(row, now)).toBe('plus')
  })
})
