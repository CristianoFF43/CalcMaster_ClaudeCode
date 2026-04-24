// ============================================================
// CalcMaster — AuthContext
// ============================================================

import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import type { User, Session } from '@supabase/supabase-js'

export type Plan = 'started' | 'pro' | 'plus'

export interface AuthState {
  user:      User | null
  session:   Session | null
  plan:      Plan
  isAdmin:   boolean
  isLoading: boolean
  isReady:   boolean
}

export interface AuthContextValue extends AuthState {
  sendMagicLink:      (email: string) => Promise<{ error: string | null }>
  signInWithPassword: (email: string, password: string) => Promise<{ error: string | null }>
  signUpWithPassword: (email: string, password: string) => Promise<{ error: string | null }>
  signOut:            () => Promise<void>
  refreshProfile:     () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

// ── Cache de sessão para isAdmin ─────────────────────────────
// Usa sessionStorage (escopo da aba) para persistir a confirmação
// de admin entre re-renders e eventos de token refresh.
// Evita queries repetidas ao banco que podem retornar false por timeout.
const adminCacheKey = (uid: string) => `cm_admin_${uid}`

function getCachedAdmin(uid: string): boolean {
  try { return sessionStorage.getItem(adminCacheKey(uid)) === '1' } catch { return false }
}
function setCachedAdmin(uid: string) {
  try { sessionStorage.setItem(adminCacheKey(uid), '1') } catch {}
}
function clearCachedAdmin(uid: string) {
  try { sessionStorage.removeItem(adminCacheKey(uid)) } catch {}
}

// ── Cache de plano ───────────────────────────────────────────
const planCacheKey = (uid: string) => `cm_plan_${uid}`

function getCachedPlan(uid: string): Plan | null {
  try {
    const v = sessionStorage.getItem(planCacheKey(uid))
    return (v === 'pro' || v === 'plus' || v === 'started') ? v as Plan : null
  } catch { return null }
}
function setCachedPlan(uid: string, plan: Plan) {
  try { sessionStorage.setItem(planCacheKey(uid), plan) } catch {}
}
function clearCachedPlan(uid: string) {
  try { sessionStorage.removeItem(planCacheKey(uid)) } catch {}
}

// ── Utilitário: timeout em qualquer Promise ──────────────────
function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>(resolve => setTimeout(() => resolve(fallback), ms)),
  ])
}

// ── Verifica admin ───────────────────────────────────────────
// 1º: cache de sessão (instantâneo)
// 2º: RPC is_admin (SECURITY DEFINER, bypass RLS)
// 3º: fallback — query direta em user_roles
// Timeout total: 6s
async function checkIsAdmin(userId: string): Promise<boolean> {
  // Cache positivo: já confirmado admin nesta sessão → retorna imediatamente
  if (getCachedAdmin(userId)) return true

  const result = await withTimeout(
    (async () => {
      try {
        const { data, error } = await (supabase as any).rpc('is_admin', { uid: userId })
        if (!error && data === true) return true
        // Fallback: query direta
        try {
          const { data: fb } = await (supabase as any)
            .from('user_roles')
            .select('role')
            .eq('user_id', userId)
            .eq('role', 'admin')
            .maybeSingle()
          return fb?.role === 'admin'
        } catch { return false }
      } catch { return false }
    })(),
    6000,
    false,
  )

  // Cacheia resultado positivo para evitar re-queries
  if (result) setCachedAdmin(userId)
  return result
}

// ── Busca plano do perfil + upgrade lazy Pro→Plus ────────────
interface FetchPlanResult {
  plan: Plan
  reliable: boolean
}

async function fetchPlan(userId: string): Promise<FetchPlanResult> {
  const cachedPlan = getCachedPlan(userId) ?? 'started'

  return withTimeout(
    (async () => {
      try {
        const { data } = await (supabase as any)
          .from('profiles')
          .select('plan, subscription_status, subscription_plan, subscription_started_at, subscription_expires_at')
          .eq('id', userId)
          .maybeSingle()

        const rawPlan = ((data as any)?.plan ?? 'started') as Plan
        const subscriptionStatus = (data as any)?.subscription_status
        const subscriptionPlan = (data as any)?.subscription_plan as 'monthly' | 'annual' | null
        const expiresAt = (data as any)?.subscription_expires_at
          ? new Date((data as any).subscription_expires_at)
          : null
        const now = new Date()
        const isActiveSubscription = subscriptionStatus === 'active' && (!!expiresAt ? expiresAt > now : false)

        // Se assinatura está ativa mas plan legado ainda não sincronizou, libera plano pago.
        let resolvedPlan: Plan = rawPlan
        if (resolvedPlan === 'started' && isActiveSubscription) {
          resolvedPlan = subscriptionPlan === 'annual' ? 'plus' : 'pro'
        }

        // Upgrade lazy Pro→Plus: ativo + 7 dias corridos + não expirado
        if (resolvedPlan === 'pro' && subscriptionStatus === 'active') {
          const startedAt = (data as any).subscription_started_at
            ? new Date((data as any).subscription_started_at)
            : null
          const sevenDaysPassed = startedAt
            ? now.getTime() - startedAt.getTime() >= 7 * 86_400_000
            : false
          const notExpired = expiresAt ? expiresAt > now : false

          if (sevenDaysPassed && notExpired) {
            ;(supabase as any)
              .from('profiles')
              .update({ plan: 'plus' })
              .eq('id', userId)
              .then(() => {})
              .catch(() => {})
            setCachedPlan(userId, 'plus')
            return { plan: 'plus' as Plan, reliable: true }
          }
        }

        setCachedPlan(userId, resolvedPlan)
        return { plan: resolvedPlan, reliable: true }
      } catch {
        return { plan: cachedPlan, reliable: false }
      }
    })(),
    5000,
    { plan: cachedPlan, reliable: false },
  )
}

// ────────────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null, session: null, plan: 'started',
    isAdmin: false, isLoading: true, isReady: false,
  })

  const fetchProfile = useCallback(async (userId: string) => {
    const [planResult, isAdmin] = await Promise.all([
      fetchPlan(userId),
      checkIsAdmin(userId),
    ])
    return { plan: planResult.plan, planReliable: planResult.reliable, isAdmin }
  }, [])

  useEffect(() => {
    let mounted = true

    // Segurança: após 12s força isReady caso algo trave
    const safetyTimer = setTimeout(() => {
      if (mounted) setState(s => s.isReady ? s : { ...s, isLoading: false, isReady: true })
    }, 12000)

    // Fonte única de verdade: onAuthStateChange
    // Não usar getSession() em paralelo — causa race condition onde
    // dois fetchProfile concorrentes sobrescrevem isAdmin: true com false.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return

        // TOKEN_REFRESHED / USER_UPDATED: preserva plan/isAdmin, só atualiza sessão
        if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
          if (session?.user && mounted) {
            setState(s => ({ ...s, user: session.user, session }))
          }
          return
        }

        // Sem sessão (SIGNED_OUT ou nenhuma sessão inicial)
        if (!session?.user) {
          if (mounted) setState({
            user: null, session: null, plan: 'started',
            isAdmin: false, isLoading: false, isReady: true,
          })
          return
        }

        // INITIAL_SESSION, SIGNED_IN, PASSWORD_RECOVERY
        // Restaura plano em cache imediatamente — elimina flash de plano gratuito no Mapa
        const cachedPlan = getCachedPlan(session.user.id)
        if (cachedPlan) {
          setState(s => ({
            ...s,
            user: session.user,
            session,
            plan: cachedPlan,
            isLoading: false,
            isReady: true,
          }))
        }

        const { plan, planReliable, isAdmin } = await fetchProfile(session.user.id)
        if (!mounted) return

        // isAdmin NUNCA regride de true → false dentro da mesma sessão.
        // Se a query retornou false por timeout/falha transitória mas o cache
        // já confirmou admin, mantém admin.
        setState(s => ({
          user: session.user,
          session,
          plan: !planReliable && plan === 'started' && s.plan !== 'started' ? s.plan : plan,
          isAdmin: s.isAdmin || isAdmin,  // true mantém true
          isLoading: false,
          isReady: true,
        }))

        // Se leitura de plano não foi confiável, tenta revalidar em seguida
        // para evitar usuário pago preso com cadeado até dar refresh manual.
        if (!planReliable) {
          setTimeout(async () => {
            if (!mounted) return
            const retry = await fetchProfile(session.user.id)
            if (!mounted || !retry.planReliable) return
            setState(s => ({
              ...s,
              plan: retry.plan,
              isAdmin: s.isAdmin || retry.isAdmin,
            }))
          }, 1400)
        }
      }
    )

    return () => {
      mounted = false
      clearTimeout(safetyTimer)
      subscription.unsubscribe()
    }
  }, [fetchProfile])

  const sendMagicLink = useCallback(async (email: string): Promise<{ error: string | null }> => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    return { error: error?.message ?? null }
  }, [])

  const signInWithPassword = useCallback(async (email: string, password: string): Promise<{ error: string | null }> => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error?.message ?? null }
  }, [])

  const signUpWithPassword = useCallback(async (email: string, password: string): Promise<{ error: string | null }> => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    return { error: error?.message ?? null }
  }, [])

  const signOut = useCallback(async () => {
    // Limpa cache de admin ao sair
    const uid = state.user?.id
    if (uid) {
      clearCachedAdmin(uid)
      clearCachedPlan(uid)
    }
    await supabase.auth.signOut()
  }, [state.user?.id])

  const refreshProfile = useCallback(async () => {
    const userId = state.user?.id
    if (!userId) return
    const { plan, planReliable, isAdmin } = await fetchProfile(userId)
    // Mesmo em refreshProfile: não regride isAdmin
    setState(s => ({
      ...s,
      plan: !planReliable && plan === 'started' && s.plan !== 'started' ? s.plan : plan,
      isAdmin: s.isAdmin || isAdmin,
    }))
  }, [state.user?.id, fetchProfile])

  return (
    <AuthContext.Provider value={{
      ...state,
      sendMagicLink, signInWithPassword, signUpWithPassword, signOut, refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>')
  return ctx
}
