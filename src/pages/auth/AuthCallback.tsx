// ============================================================
// CalcMaster — Callback de autenticação Magic Link
// Supabase redireciona para /auth/callback após o clique no link
// ============================================================

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'

export default function AuthCallback() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let done = false

    async function handleSession(session: import('@supabase/supabase-js').Session | null) {
      if (done || !session) return
      done = true
      // Onboarding não existe ainda — sempre vai para dashboard
      navigate('/dashboard', { replace: true })
    }

    // 1) Tenta pegar a sessão imediatamente (força a troca do code PKCE na URL)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        handleSession(session)
      }
    })

    // 2) Escuta o evento SIGNED_IN como fallback (cobre a troca assíncrona)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session) handleSession(session)
      }
    )

    // Timeout de segurança — se não autenticar em 10s, mostra erro
    const timeout = setTimeout(() => {
      if (!done) setError('Tempo esgotado. O link pode ter expirado. Solicite um novo.')
    }, 10000)

    return () => {
      subscription.unsubscribe()
      clearTimeout(timeout)
    }
  }, [navigate])

  if (error) {
    return (
      <div style={{
        minHeight: '100vh', background: '#0A0A0F', display: 'flex',
        alignItems: 'center', justifyContent: 'center', flexDirection: 'column',
        gap: 16, padding: 32,
      }}>
        <p style={{ color: '#EF4444', fontSize: 16, textAlign: 'center' }}>{error}</p>
        <button
          onClick={() => navigate('/login')}
          style={{
            background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
            color: '#F8F8FF', border: 'none', borderRadius: 10,
            padding: '10px 24px', cursor: 'pointer', fontSize: 15, fontWeight: 600,
          }}
        >
          Voltar ao login
        </button>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#0A0A0F', display: 'flex',
      alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16,
    }}>
      {/* Spinner minimalista */}
      <div style={{
        width: 40, height: 40, borderRadius: '50%',
        border: '3px solid rgba(124,58,237,0.2)',
        borderTopColor: '#7C3AED',
        animation: 'spin 0.8s linear infinite',
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <p style={{ color: '#9CA3AF', fontSize: 15 }}>Autenticando...</p>
    </div>
  )
}
