// ============================================================
// CalcMaster - Callback de autenticacao por e-mail
// Suporta Magic Link, confirmacao de cadastro e recovery
// ============================================================

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'

function getAuthParam(key: string): string | null {
  const search = new URLSearchParams(window.location.search)
  const bySearch = search.get(key)
  if (bySearch) return bySearch

  const hashRaw = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash
  if (!hashRaw) return null

  const hash = new URLSearchParams(hashRaw)
  return hash.get(key)
}

function cleanupAuthUrl() {
  window.history.replaceState({}, '', window.location.pathname)
}

export default function AuthCallback() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let done = false
    let timeoutId: ReturnType<typeof setTimeout> | null = null
    let subscription: { unsubscribe: () => void } | null = null

    async function resolveAuthRedirect() {
      const type = getAuthParam('type')
      const flow = getAuthParam('flow')
      const code = getAuthParam('code')
      const accessToken = getAuthParam('access_token')
      const refreshToken = getAuthParam('refresh_token')
      const errorDescription = getAuthParam('error_description')
      const errorCode = getAuthParam('error_code')
      const search = window.location.search ?? ''
      const hash = window.location.hash ?? ''
      const suffix = `${search}${hash}`

      if ((errorCode || errorDescription) && !done) {
        done = true
        setError(errorDescription ?? 'Falha no link de autenticacao. Solicite um novo.')
        return
      }

      // Recovery: encaminha para a tela dedicada preservando payload.
      // Evita consumo duplicado do token e loops de redirecionamento.
      if ((type === 'recovery' || flow === 'recovery') && !done) {
        done = true
        navigate(`/auth/reset-password${suffix}`, { replace: true })
        return
      }

      const goAfterAuth = () => {
        cleanupAuthUrl()
        navigate('/dashboard', { replace: true })
      }

      // 1) Tenta exchange PKCE, se houver code na URL.
      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code)
        if (!error && data.session && !done) {
          done = true
          goAfterAuth()
          return
        }
      }

      // 2) Hash token flow (fallback para templates/configs antigas)
      if (accessToken && refreshToken) {
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        })
        if (!error && data.session && !done) {
          done = true
          goAfterAuth()
          return
        }
      }

      // 3) Fallback: sessao ja criada
      const { data: { session } } = await supabase.auth.getSession()
      if (session && !done) {
        done = true
        goAfterAuth()
        return
      }

      // 4) Ultimo recurso: aguarda evento de auth.
      const authSub = supabase.auth.onAuthStateChange((event, s) => {
        if (!s || done) return
        done = true
        if (subscription) subscription.unsubscribe()

        if (event === 'PASSWORD_RECOVERY') {
          navigate(`/auth/reset-password${suffix}`, { replace: true })
        } else {
          goAfterAuth()
        }
      })
      subscription = authSub.data.subscription

      timeoutId = setTimeout(() => {
        if (!done) {
          done = true
          setError('Nao foi possivel validar o link. Solicite um novo.')
        }
      }, 10000)
    }

    resolveAuthRedirect()
    return () => {
      done = true
      if (timeoutId) clearTimeout(timeoutId)
      if (subscription) subscription.unsubscribe()
    }
  }, [navigate])

  if (error) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#0A0A0F',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: 16,
        padding: 32,
      }}>
        <p style={{ color: '#EF4444', fontSize: 16, textAlign: 'center' }}>{error}</p>
        <button
          onClick={() => navigate('/login')}
          style={{
            background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
            color: '#F8F8FF',
            border: 'none',
            borderRadius: 10,
            padding: '10px 24px',
            cursor: 'pointer',
            fontSize: 15,
            fontWeight: 600,
          }}
        >
          Voltar ao login
        </button>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0A0A0F',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      gap: 16,
    }}>
      <div style={{
        width: 40,
        height: 40,
        borderRadius: '50%',
        border: '3px solid rgba(124,58,237,0.2)',
        borderTopColor: '#7C3AED',
        animation: 'spin 0.8s linear infinite',
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <p style={{ color: '#9CA3AF', fontSize: 15 }}>Autenticando...</p>
    </div>
  )
}
