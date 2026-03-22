// ============================================================
// CalcMaster — Redefinir senha
// Usuário chega aqui via link no e-mail (PKCE recovery flow)
// ============================================================

import { useState, useEffect } from 'react'
import type { FormEvent, CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import PasswordInput from '@/components/ui/PasswordInput'

type Step = 'loading' | 'form' | 'success' | 'error'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const [step, setStep]         = useState<Step>('loading')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [error, setError]       = useState<string | null>(null)
  const [busy, setBusy]         = useState(false)

  // Supabase envia o recovery token via ?code= (PKCE)
  // Precisamos fazer o exchange antes de mostrar o formulário
  useEffect(() => {
    async function init() {
      const params = new URLSearchParams(window.location.search)
      const code   = params.get('code')

      if (code) {
        const { error: err } = await supabase.auth.exchangeCodeForSession(code)
        if (err) { setStep('error'); return }
        // Limpa o code da URL sem redirecionar
        window.history.replaceState({}, '', window.location.pathname)
        setStep('form')
        return
      }

      // Fallback: sessão recovery já estabelecida (implicit flow)
      const { data: { session } } = await supabase.auth.getSession()
      if (session) { setStep('form'); return }

      setStep('error')
    }
    init()
  }, [])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 6)     { setError('A senha deve ter ao menos 6 caracteres.'); return }
    if (password !== confirm)     { setError('As senhas não coincidem.'); return }

    setBusy(true)
    const { error: err } = await supabase.auth.updateUser({ password })
    setBusy(false)

    if (err) { setError('Erro ao redefinir. Tente solicitar um novo link.'); return }
    setStep('success')
  }

  // ── Loading ──
  if (step === 'loading') return (
    <div style={{ ...s.container }}>
      <div style={s.spinner} />
      <style>{spinnerCSS}</style>
      <p style={{ color: '#9CA3AF', fontSize: 15, marginTop: 16 }}>Verificando link...</p>
    </div>
  )

  return (
    <div style={s.container}>
      <style>{spinnerCSS + focusCSS}</style>

      <div style={s.card}>
        {/* Logo */}
        <div style={s.logoArea}>
          <svg width="60" height="60" viewBox="0 0 96 96" fill="none"
            style={{ filter: 'drop-shadow(0 4px 20px rgba(124,58,237,0.45))' }}>
            <circle cx="48" cy="48" r="48" fill="#12121A" />
            <circle cx="48" cy="48" r="46" fill="url(#lg2)" fillOpacity="0.12" />
            <circle cx="48" cy="48" r="46" stroke="url(#lg2)" strokeWidth="1.5" />
            <text x="48" y="63" textAnchor="middle"
              fontFamily="'Georgia',serif" fontSize="52" fontWeight="700" fill="url(#lg2)">Σ</text>
            <defs>
              <linearGradient id="lg2" x1="20" y1="20" x2="76" y2="76" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#A78BFA" />
                <stop offset="100%" stopColor="#7C3AED" />
              </linearGradient>
            </defs>
          </svg>
          <span style={s.brand}>Calc<span style={s.brandAccent}>Master</span></span>
        </div>

        {/* ── Link inválido ── */}
        {step === 'error' && (
          <div style={s.centeredMsg}>
            <div style={s.bigIcon}>⚠️</div>
            <h2 style={s.heading}>Link inválido</h2>
            <p style={s.sub}>
              Este link de redefinição é inválido ou já expirou.<br />
              Solicite um novo link de redefinição.
            </p>
            <button style={s.btn} onClick={() => navigate('/forgot-password')}>
              Solicitar novo link
            </button>
          </div>
        )}

        {/* ── Formulário ── */}
        {step === 'form' && (
          <>
            <h1 style={s.heading}>Nova senha</h1>
            <p style={s.sub}>Escolha uma senha forte para sua conta.</p>

            <form onSubmit={handleSubmit} style={s.form}>
              <PasswordInput
                placeholder="Nova senha (mín. 6 caracteres)"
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

              {/* Indicador de força */}
              {password.length > 0 && (
                <div style={s.strengthBar}>
                  {[1,2,3,4].map(i => {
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
                style={{ ...s.btn, opacity: busy || !password || !confirm ? 0.6 : 1, cursor: busy || !password || !confirm ? 'not-allowed' : 'pointer' }}
              >
                {busy ? 'Salvando...' : 'Salvar nova senha'}
              </button>
            </form>
          </>
        )}

        {/* ── Sucesso ── */}
        {step === 'success' && (
          <div style={s.centeredMsg}>
            <div style={s.bigIcon}>✅</div>
            <h2 style={s.heading}>Senha redefinida!</h2>
            <p style={s.sub}>
              Sua senha foi atualizada com sucesso.<br />
              Agora você pode entrar com a nova senha.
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

// ── Força da senha ────────────────────────────────────────────

function getStrength(pw: string): 1 | 2 | 3 | 4 {
  let score = 0
  if (pw.length >= 8)              score++
  if (/[A-Z]/.test(pw))            score++
  if (/[0-9]/.test(pw))            score++
  if (/[^A-Za-z0-9]/.test(pw))    score++
  return (Math.max(1, score) as 1 | 2 | 3 | 4)
}

const STRENGTH_COLOR: Record<number, string> = {
  1: '#EF4444', 2: '#F59E0B', 3: '#10B981', 4: '#7C3AED',
}
const STRENGTH_LABEL: Record<number, string> = {
  1: 'Fraca', 2: 'Razoável', 3: 'Boa', 4: 'Forte',
}

// ── Estilos ───────────────────────────────────────────────────

const s: Record<string, CSSProperties> = {
  container: {
    minHeight: '100vh', background: '#0A0A0F',
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    padding: 24, position: 'relative',
  },
  card: {
    background: '#12121A', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 20, padding: '36px 32px', width: '100%', maxWidth: 420,
  },
  logoArea: {
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', marginBottom: 28,
  },
  brand: {
    fontSize: 22, fontWeight: 700, color: '#F8F8FF',
    fontFamily: '"Space Grotesk", system-ui, sans-serif',
    letterSpacing: '-0.5px', marginTop: 8,
  },
  brandAccent: { color: '#7C3AED' },
  heading: {
    color: '#F8F8FF', fontSize: 22, fontWeight: 600,
    margin: '0 0 6px', fontFamily: '"Space Grotesk", system-ui, sans-serif',
  },
  sub: { color: '#9CA3AF', fontSize: 13, lineHeight: 1.6, margin: '0 0 20px' },
  form: { display: 'flex', flexDirection: 'column', gap: 10 },
  input: {
    background: '#1A1A26', border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: 10, padding: '11px 14px', color: '#F8F8FF',
    fontSize: 15, fontFamily: 'inherit', outline: 'none',
    width: '100%', boxSizing: 'border-box',
  },
  strengthBar: {
    display: 'flex', alignItems: 'center', gap: 4, marginTop: 2,
  },
  strengthSegment: {
    flex: 1, height: 3, borderRadius: 2, transition: 'background 0.3s',
  },
  strengthLabel: {
    fontSize: 11, fontWeight: 600, marginLeft: 4, minWidth: 48,
  },
  error: { color: '#EF4444', fontSize: 13, margin: 0 },
  btn: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF', border: 'none', borderRadius: 10,
    padding: '12px 20px', fontSize: 15, fontWeight: 600,
    fontFamily: 'inherit', marginTop: 4, width: '100%',
    cursor: 'pointer', transition: 'all 0.2s',
  },
  centeredMsg: { textAlign: 'center', padding: '8px 0' },
  bigIcon: { fontSize: 44, marginBottom: 12 },
  backBtn: {
    background: 'none', border: 'none', color: '#6B7280',
    cursor: 'pointer', fontSize: 13, marginTop: 20,
    fontFamily: 'inherit', transition: 'color 0.2s',
  },
  spinner: {
    width: 40, height: 40, borderRadius: '50%',
    border: '3px solid rgba(124,58,237,0.2)',
    borderTopColor: '#7C3AED',
    animation: 'spin 0.8s linear infinite',
  },
}

const spinnerCSS = `@keyframes spin { to { transform: rotate(360deg); } }`
const focusCSS   = `input:focus { border-color: rgba(124,58,237,0.6) !important; box-shadow: 0 0 0 3px rgba(124,58,237,0.15); }`
