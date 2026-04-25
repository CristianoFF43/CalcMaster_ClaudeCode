import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { hasPaidSubscriptionAccess } from '@/lib/subscription-access'

export interface SubscriptionState {
  isActive:       boolean
  isPremium:      boolean
  plan:           'monthly' | 'annual' | null
  expiresAt:      Date | null
  daysRemaining:  number | null
  isExpiringSoon: boolean  // true se ≤ 7 dias para expirar
  loading:        boolean
}

const DEFAULT_STATE: SubscriptionState = {
  isActive:       false,
  isPremium:      false,
  plan:           null,
  expiresAt:      null,
  daysRemaining:  null,
  isExpiringSoon: false,
  loading:        true,
}

export function useSubscription(): SubscriptionState {
  const { user, plan: legacyPlan } = useAuth()
  const [state, setState] = useState<SubscriptionState>(DEFAULT_STATE)

  const fetchSubscription = useCallback(async () => {
    if (!user?.id) {
      setState({ ...DEFAULT_STATE, loading: false })
      return
    }

    try {
      const { data } = await supabase
        .from('profiles')
        .select('subscription_status, subscription_plan, subscription_expires_at')
        .eq('id', user.id)
        .maybeSingle()

      const now = new Date()

      // isActive: status 'active' E data de expiração no futuro
      const expiresAt = data?.subscription_expires_at
        ? new Date(data.subscription_expires_at)
        : null

      const isActive = hasPaidSubscriptionAccess({
        subscription_status: data?.subscription_status,
        subscription_expires_at: data?.subscription_expires_at,
      }, now)

      // Fallback: se o plan legado for pro/plus mas subscription_* ainda não foi migrado
      const isPremium = isActive || legacyPlan === 'pro' || legacyPlan === 'plus'

      const daysRemaining = expiresAt && isActive
        ? Math.ceil((expiresAt.getTime() - now.getTime()) / 86400000)
        : null

      setState({
        isActive,
        isPremium,
        plan:           (data?.subscription_plan as 'monthly' | 'annual' | null) ?? null,
        expiresAt,
        daysRemaining,
        isExpiringSoon: daysRemaining !== null && daysRemaining <= 7,
        loading:        false,
      })
    } catch {
      // Em caso de erro, usa plan legado como fallback
      const isPremium = legacyPlan === 'pro' || legacyPlan === 'plus'
      setState({
        ...DEFAULT_STATE,
        isActive:  isPremium,
        isPremium,
        loading:   false,
      })
    }
  }, [user?.id, legacyPlan])

  useEffect(() => {
    fetchSubscription()
  }, [fetchSubscription])

  // Refresh ao focar a aba (usuário pode ter assinado em outra aba)
  useEffect(() => {
    const onFocus = () => { fetchSubscription() }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [fetchSubscription])

  return state
}
