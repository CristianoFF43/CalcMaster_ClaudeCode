// ============================================================
// CalcMaster — Esqueci minha senha
// Envia e-mail de redefinição via Supabase
// ============================================================

import { useState } from 'react'
import type { FormEvent, CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useIsMobile } from '@/hooks/useIsMobile'

type Step = 'form' | 'sent'

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)
  const [step, setStep]     = useState<Step>('form')
  const [email, setEmail]   = useState('')
  const [error, setError]   = useState<string | null>(null)
  const [busy, setBusy]     = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const em = email.trim().toLowerCase()
    if (!em || !em.includes('@')) { setError('Digite um e-mail válido.'); return }

    setBusy(true)
    const { error: err } = await supabase.auth.resetPasswordForEmail(em, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    })
    setBusy(false)

    if (err) { setError('Erro ao enviar. Verifique o e-mail e tente novamente.'); return }
    setStep('sent')
  }

  return (
    <div style={{ ...s.container, padding: isMobile ? (isNarrow ? 14 : 16) : 24 }}>
      <style>{spinnerCSS + focusCSS}</style>

      <div style={{ ...s.card, padding: isMobile ? (isNarrow ? '24px 16px' : '28px 20px') : '36px 32px' }}>
        {/* Logo */}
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

        {step === 'sent' ? (
          <div style={s.centeredMsg}>
            <div style={s.bigIcon}>✉️</div>
            <h2 style={s.heading}>E-mail enviado!</h2>
            <p style={s.sub}>
              Enviamos um link de redefinição para{' '}
              <strong style={{ color: '#F8F8FF' }}>{email}</strong>.<br />
              O link expira em <strong style={{ color: '#A78BFA' }}>60 minutos</strong>.
            </p>
            <p style={{ ...s.sub, fontSize: 12, color: '#6B7280' }}>
              Não recebeu? Verifique o spam ou{' '}
              <button style={s.linkBtn} onClick={() => setStep('form')}>tente novamente</button>.
            </p>
          </div>
        ) : (
          <>
            <h1 style={s.heading}>Esqueci minha senha</h1>
            <p style={s.sub}>
              Digite seu e-mail e enviaremos um link para você criar uma nova senha.
            </p>

            <form onSubmit={handleSubmit} style={s.form}>
              <input
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                style={s.input}
                autoComplete="email"
                    inputMode="email"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                disabled={busy}
                autoFocus
              />
              {error && <p style={s.error}>{error}</p>}
              <button
                type="submit"
                disabled={busy || !email.trim()}
                style={{ ...s.btn, opacity: busy || !email.trim() ? 0.6 : 1, cursor: busy || !email.trim() ? 'not-allowed' : 'pointer' }}
              >
                {busy ? 'Enviando...' : 'Enviar link de redefinição'}
              </button>
            </form>
          </>
        )}
      </div>

      <button style={s.backBtn} onClick={() => navigate('/login')}>
        ← Voltar ao login
      </button>
    </div>
  )
}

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
  error: { color: '#EF4444', fontSize: 13, margin: 0 },
  btn: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF', border: 'none', borderRadius: 10,
    padding: '12px 20px', fontSize: 15, fontWeight: 600,
    fontFamily: 'inherit', marginTop: 4, width: '100%', transition: 'all 0.2s',
  },
  linkBtn: {
    background: 'none', border: 'none', color: '#A78BFA',
    cursor: 'pointer', fontSize: 13, padding: 0,
    fontFamily: 'inherit', textDecoration: 'underline',
  },
  centeredMsg: { textAlign: 'center', padding: '8px 0' },
  bigIcon: { fontSize: 44, marginBottom: 12 },
  backBtn: {
    background: 'none', border: 'none', color: '#6B7280',
    cursor: 'pointer', fontSize: 13, marginTop: 20,
    fontFamily: 'inherit', transition: 'color 0.2s',
  },
}

const spinnerCSS = `@keyframes spin { to { transform: rotate(360deg); } }`
const focusCSS   = `input:focus { border-color: rgba(124,58,237,0.6) !important; box-shadow: 0 0 0 3px rgba(124,58,237,0.15); }`

