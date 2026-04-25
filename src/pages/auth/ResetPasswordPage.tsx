// ============================================================
// CalcMaster - Redefinir senha por link de recovery
// ============================================================

import { useState, useEffect } from 'react'
import type { FormEvent, CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useIsMobile } from '@/hooks/useIsMobile'
import PasswordInput from '@/components/ui/PasswordInput'

type Step = 'loading' | 'form' | 'success' | 'error'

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

function hasInboundAuthPayload() {
  return Boolean(
    getAuthParam('code')
    || getAuthParam('access_token')
    || getAuthParam('refresh_token')
    || getAuthParam('token_hash')
    || getAuthParam('type')
  )
}

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)
  const [step, setStep] = useState<Step>('loading')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [linkError, setLinkError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let mounted = true
    let timeoutId: ReturnType<typeof setTimeout> | null = null
    let subscription: { unsubscribe: () => void } | null = null

    const openForm = () => {
      if (!mounted) return
      if (timeoutId) {
        clearTimeout(timeoutId)
        timeoutId = null
      }
      if (subscription) {
        subscription.unsubscribe()
        subscription = null
      }
      cleanupAuthUrl()
      setStep('form')
    }

    const openFormFromExistingSession = async (): Promise<boolean> => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!mounted) return false
      if (!session) return false
      openForm()
      return true
    }

    async function init() {
      const errorDescription = getAuthParam('error_description')
      const errorCode = getAuthParam('error_code')
      if (errorCode || errorDescription) {
        if (!mounted) return
        setLinkError(errorDescription ?? 'Link invalido ou expirado.')
        setStep('error')
        return
      }

      const code = getAuthParam('code')
      const accessToken = getAuthParam('access_token')
      const refreshToken = getAuthParam('refresh_token')
      const tokenHash = getAuthParam('token_hash')
      const type = getAuthParam('type')

      // 1) PKCE/code flow
      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code)
        if (!mounted) return
        if (error || !data.session) {
          if (await openFormFromExistingSession()) return
          setLinkError('Nao foi possivel validar o link de redefinicao. Solicite um novo.')
          setStep('error')
          return
        }
        openForm()
        return
      }

      // 2) Hash token flow (access + refresh)
      if (accessToken && refreshToken) {
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        })
        if (!mounted) return
        if (error || !data.session) {
          if (await openFormFromExistingSession()) return
          setLinkError('Nao foi possivel validar o link de redefinicao. Solicite um novo.')
          setStep('error')
          return
        }
        openForm()
        return
      }

      // 3) token_hash flow (algumas configs/templates)
      if (tokenHash && type === 'recovery') {
        const { data, error } = await supabase.auth.verifyOtp({
          type: 'recovery',
          token_hash: tokenHash,
        })
        if (!mounted) return
        if (error || !data.session) {
          if (await openFormFromExistingSession()) return
          setLinkError('Link invalido ou expirado. Solicite um novo.')
          setStep('error')
          return
        }
        openForm()
        return
      }

      // 4) Sem payload: usa sessão ativa, se existir.
      const { data: { session } } = await supabase.auth.getSession()
      if (session) {
        openForm()
        return
      }

      // Fallback: aguarda o evento de recovery/signed-in.
      const authSub = supabase.auth.onAuthStateChange((event, s) => {
        if (!s) return
        if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          openForm()
        }
      })
      subscription = authSub.data.subscription

      timeoutId = setTimeout(() => {
        if (!mounted) return
        setLinkError(
          hasInboundAuthPayload()
            ? 'Nao foi possivel validar o link de redefinicao. Solicite um novo.'
            : 'Sessao de recuperacao nao encontrada. Abra o link recebido por e-mail.'
        )
        setStep('error')
      }, 10000)
    }

    init()

    return () => {
      mounted = false
      if (timeoutId) clearTimeout(timeoutId)
      if (subscription) subscription.unsubscribe()
    }
  }, [])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 6) {
      setError('A senha deve ter ao menos 6 caracteres.')
      return
    }
    if (password !== confirm) {
      setError('As senhas nao coincidem.')
      return
    }

    setBusy(true)
    const { error: err } = await supabase.auth.updateUser({ password })
    setBusy(false)

    if (err) {
      setError('Erro ao redefinir. Solicite um novo link e tente novamente.')
      return
    }
    setStep('success')
  }

  if (step === 'loading') {
    return (
      <div style={{ ...s.container, padding: isMobile ? (isNarrow ? 14 : 16) : 24 }}>
        <div style={s.spinner} />
        <style>{spinnerCSS}</style>
        <p style={{ color: '#9CA3AF', fontSize: 15, marginTop: 16 }}>Validando link...</p>
      </div>
    )
  }

  return (
    <div style={{ ...s.container, padding: isMobile ? (isNarrow ? 14 : 16) : 24 }}>
      <style>{spinnerCSS + focusCSS}</style>

      <div style={{ ...s.card, padding: isMobile ? (isNarrow ? '24px 16px' : '28px 20px') : '36px 32px' }}>
        <div style={s.logoArea}>
          <img
            src="/logo-calcmaster.png"
            alt="CalcMaster"
            style={{ ...s.logoImage, width: isMobile ? (isNarrow ? 124 : 142) : 160 }}
          />
          <span style={{ ...s.brand, fontSize: isMobile ? (isNarrow ? 19 : 21) : 22 }}>
            Calc<span style={s.brandAccent}>Master</span>
          </span>
        </div>

        {step === 'error' && (
          <div style={s.centeredMsg}>
            <div style={s.bigIcon}>!</div>
            <h2 style={s.heading}>Link invalido</h2>
            <p style={s.sub}>
              {linkError ?? 'Este link e invalido ou ja expirou.'}
            </p>
            <button style={s.btn} onClick={() => navigate('/forgot-password')}>
              Solicitar novo link
            </button>
          </div>
        )}

        {step === 'form' && (
          <>
            <h1 style={s.heading}>Nova senha</h1>
            <p style={s.sub}>Escolha uma senha forte para sua conta.</p>

            <form onSubmit={handleSubmit} style={s.form}>
              <PasswordInput
                placeholder="Nova senha (min. 6 caracteres)"
                value={password}
                onChange={e => setPassword(e.target.value)}
                inputStyle={s.input}
                autoComplete="new-password"
                disabled={busy}
              />
              <PasswordInput
                placeholder="Confirmar nova senha"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                inputStyle={s.input}
                autoComplete="new-password"
                disabled={busy}
              />

              {password.length > 0 && (
                <div style={s.strengthBar}>
                  {[1, 2, 3, 4].map(i => {
                    const strength = getStrength(password)
                    return (
                      <div key={i} style={{
                        ...s.strengthSegment,
                        background: i <= strength ? STRENGTH_COLOR[strength] : 'rgba(255,255,255,0.08)',
                      }} />
                    )
                  })}
                  <span style={{ ...s.strengthLabel, color: STRENGTH_COLOR[getStrength(password)] }}>
                    {STRENGTH_LABEL[getStrength(password)]}
                  </span>
                </div>
              )}

              {error && <p style={s.error}>{error}</p>}

              <button
                type="submit"
                disabled={busy || !password || !confirm}
                style={{
                  ...s.btn,
                  opacity: busy || !password || !confirm ? 0.6 : 1,
                  cursor: busy || !password || !confirm ? 'not-allowed' : 'pointer',
                }}
              >
                {busy ? 'Salvando...' : 'Salvar nova senha'}
              </button>
            </form>
          </>
        )}

        {step === 'success' && (
          <div style={s.centeredMsg}>
            <div style={s.bigIcon}>OK</div>
            <h2 style={s.heading}>Senha redefinida!</h2>
            <p style={s.sub}>
              Sua senha foi atualizada com sucesso.
              <br />
              Agora voce pode entrar com a nova senha.
            </p>
            <button style={s.btn} onClick={() => navigate('/login')}>
              Ir para o login
            </button>
          </div>
        )}
      </div>

      {step === 'form' && (
        <button style={s.backBtn} onClick={() => navigate('/login')}>
          ← Voltar ao login
        </button>
      )}
    </div>
  )
}

function getStrength(pw: string): 1 | 2 | 3 | 4 {
  let score = 0
  if (pw.length >= 8) score++
  if (/[A-Z]/.test(pw)) score++
  if (/[0-9]/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  return (Math.max(1, score) as 1 | 2 | 3 | 4)
}

const STRENGTH_COLOR: Record<number, string> = {
  1: '#EF4444',
  2: '#F59E0B',
  3: '#10B981',
  4: '#7C3AED',
}

const STRENGTH_LABEL: Record<number, string> = {
  1: 'Fraca',
  2: 'Razoavel',
  3: 'Boa',
  4: 'Forte',
}

const s: Record<string, CSSProperties> = {
  container: {
    minHeight: '100vh',
    background: '#0A0A0F',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    position: 'relative',
  },
  card: {
    background: '#12121A',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: '36px 32px',
    width: '100%',
    maxWidth: 420,
  },
  logoArea: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: 28,
  },
  logoImage: {
    width: 160,
    maxWidth: '100%',
    height: 'auto',
    display: 'block',
    background: 'transparent',
    filter: 'drop-shadow(0 6px 18px rgba(124,58,237,0.28))',
  },
  brand: {
    fontSize: 22,
    fontWeight: 700,
    color: '#F8F8FF',
    fontFamily: '"Syne", system-ui, sans-serif',
    letterSpacing: '-0.4px',
    marginTop: 8,
    lineHeight: 1.1,
  },
  brandAccent: { color: '#A78BFA' },
  heading: {
    color: '#F8F8FF',
    fontSize: 22,
    fontWeight: 600,
    margin: '0 0 6px',
    fontFamily: '"Space Grotesk", system-ui, sans-serif',
  },
  sub: { color: '#9CA3AF', fontSize: 13, lineHeight: 1.6, margin: '0 0 20px' },
  form: { display: 'flex', flexDirection: 'column', gap: 10 },
  input: {
    background: '#1A1A26',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: 10,
    padding: '11px 14px',
    color: '#F8F8FF',
    fontSize: 15,
    fontFamily: 'inherit',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  },
  strengthBar: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  strengthSegment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    transition: 'background 0.3s',
  },
  strengthLabel: {
    fontSize: 11,
    fontWeight: 600,
    marginLeft: 4,
    minWidth: 56,
  },
  error: { color: '#EF4444', fontSize: 13, margin: 0 },
  btn: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF',
    border: 'none',
    borderRadius: 10,
    padding: '12px 20px',
    fontSize: 15,
    fontWeight: 600,
    fontFamily: 'inherit',
    marginTop: 4,
    width: '100%',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  centeredMsg: { textAlign: 'center', padding: '8px 0' },
  bigIcon: { fontSize: 36, marginBottom: 12, fontWeight: 700, color: '#A78BFA' },
  backBtn: {
    background: 'none',
    border: 'none',
    color: '#6B7280',
    cursor: 'pointer',
    fontSize: 13,
    marginTop: 20,
    fontFamily: 'inherit',
    transition: 'color 0.2s',
  },
  spinner: {
    width: 40,
    height: 40,
    borderRadius: '50%',
    border: '3px solid rgba(124,58,237,0.2)',
    borderTopColor: '#7C3AED',
    animation: 'spin 0.8s linear infinite',
  },
}

const spinnerCSS = `@keyframes spin { to { transform: rotate(360deg); } }`
const focusCSS = `input:focus { border-color: rgba(124,58,237,0.6) !important; box-shadow: 0 0 0 3px rgba(124,58,237,0.15); }`

