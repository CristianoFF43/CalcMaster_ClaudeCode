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

// ── Busca plano do perfil ────────────────────────────────────
async function fetchPlan(userId: string): Promise<Plan> {
  return withTimeout(
    (async () => {
      try {
        const { data } = await (supabase as any)
          .from('profiles')
          .select('plan')
          .eq('id', userId)
          .maybeSingle()
        return ((data as any)?.plan ?? 'started') as Plan
      } catch { return 'started' as Plan }
    })(),
    5000,
    'started' as Plan,
  )
}

// ────────────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null, session: null, plan: 'started',
    isAdmin: false, isLoading: true, isReady: false,
  })

  const fetchProfile = useCallback(async (userId: string) => {
    const [plan, isAdmin] = await Promise.all([
      fetchPlan(userId),
      checkIsAdmin(userId),
    ])
    return { plan, isAdmin }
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
        const { plan, isAdmin } = await fetchProfile(session.user.id)
        if (!mounted) return

        // isAdmin NUNCA regride de true → false dentro da mesma sessão.
        // Se a query retornou false por timeout/falha transitória mas o cache
        // já confirmou admin, mantém admin.
        setState(s => ({
          user: session.user,
          session,
          plan,
          isAdmin: s.isAdmin || isAdmin,  // true mantém true
          isLoading: false,
          isReady: true,
        }))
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
    if (uid) clearCachedAdmin(uid)
    await supabase.auth.signOut()
  }, [state.user?.id])

  const refreshProfile = useCallback(async () => {
    const userId = state.user?.id
    if (!userId) return
    const { plan, isAdmin } = await fetchProfile(userId)
    // Mesmo em refreshProfile: não regride isAdmin
    setState(s => ({ ...s, plan, isAdmin: s.isAdmin || isAdmin }))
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
