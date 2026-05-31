// ============================================================
// CalcMaster - Callback de autenticacao por e-mail
// Suporta Magic Link, confirmacao de cadastro e recovery
// Confia em detectSessionInUrl=true: Supabase consome tokens
// automaticamente. Aqui apenas decidimos o destino final.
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

    const errorDescription = getAuthParam('error_description')
    const errorCode = getAuthParam('error_code')
    if (errorCode || errorDescription) {
      setError(errorDescription ?? 'Falha no link de autenticacao. Solicite um novo.')
      return
    }

    // Recovery: encaminha imediatamente para a tela dedicada,
    // preservando hash/query para que ela conclua a sessão.
    const type = getAuthParam('type')
    if (type === 'recovery') {
      const suffix = `${window.location.search ?? ''}${window.location.hash ?? ''}`
      navigate(`/auth/reset-password${suffix}`, { replace: true })
      return
    }

    const goAfterAuth = () => {
      if (done) return
      done = true
      cleanupAuthUrl()
      navigate('/dashboard', { replace: true })
    }

    // 1) Sessão pode já ter sido criada por detectSessionInUrl
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session && !done) goAfterAuth()
    })

    // 2) Caso ainda esteja em processamento, aguarda o evento
    const authSub = supabase.auth.onAuthStateChange((event, s) => {
      if (!s || done) return
      if (event === 'PASSWORD_RECOVERY') {
        done = true
        if (subscription) subscription.unsubscribe()
        const suffix = `${window.location.search ?? ''}${window.location.hash ?? ''}`
        navigate(`/auth/reset-password${suffix}`, { replace: true })
        return
      }
      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
        if (subscription) subscription.unsubscribe()
        goAfterAuth()
      }
    })
    subscription = authSub.data.subscription

    timeoutId = setTimeout(() => {
      if (!done) {
        done = true
        setError('Nao foi possivel validar o link. Solicite um novo.')
      }
    }, 8000)

    return () => {
      done = true
      if (timeoutId) clearTimeout(timeoutId)
      if (subscription) subscription.unsubscribe()
    }
  }, [navigate])

  if (error) {
    return (
      <div style={{
        minHeight: '100dvh',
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
      minHeight: '100dvh',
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
