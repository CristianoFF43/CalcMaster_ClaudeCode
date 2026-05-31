// ============================================================
// CalcMaster — Página de Login (Bloco 2)
// Dois métodos: e-mail + senha  |  link mágico
// ============================================================

import React, { useState } from 'react'
import type { FormEvent, CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useIsMobile } from '@/hooks/useIsMobile'
import PasswordInput from '@/components/ui/PasswordInput'

type Method = 'password' | 'magic'
type PwStep = 'signin' | 'signup' | 'confirm_signup'
type MagicStep = 'form' | 'sent'

export default function MagicLinkPage() {
  const { sendMagicLink, signInWithPassword, signUpWithPassword, isLoading, user, isReady } = useAuth()
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)

  // Navega ao dashboard assim que a sessão for confirmada pelo AuthContext
  // (evita race condition entre navigate() imediato e onAuthStateChange)
  React.useEffect(() => {
    if (isReady && user) navigate('/dashboard', { replace: true })
  }, [user, isReady, navigate])

  const [method, setMethod] = useState<Method>('password')

  // Estado — senha
  const [pwStep, setPwStep]       = useState<PwStep>('signin')
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [confirm, setConfirm]     = useState('')
  const [pwError, setPwError]     = useState<string | null>(null)
  const [isBusy, setIsBusy]       = useState(false)

  // Estado — magic link
  const [magicStep, setMagicStep]   = useState<MagicStep>('form')
  const [magicEmail, setMagicEmail] = useState('')
  const [magicError, setMagicError] = useState<string | null>(null)
  const [isSending, setIsSending]   = useState(false)

  // ─── Handlers — senha ─────────────────────────────────────

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault()
    setPwError(null)
    const em = email.trim().toLowerCase()
    if (!em || !password) { setPwError('Preencha e-mail e senha.'); return }
    setIsBusy(true)
    const { error } = await signInWithPassword(em, password)
    setIsBusy(false)
    if (error) {
      setPwError(translateError(error))
    }
    // Navegação automática via useEffect quando user ficar disponível no AuthContext
  }

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault()
    setPwError(null)
    const em = email.trim().toLowerCase()
    if (!em || !password) { setPwError('Preencha todos os campos.'); return }
    if (password.length < 6) { setPwError('Senha deve ter ao menos 6 caracteres.'); return }
    if (password !== confirm) { setPwError('As senhas não coincidem.'); return }
    setIsBusy(true)
    const { error } = await signUpWithPassword(em, password)
    setIsBusy(false)
    if (error) { setPwError(translateError(error)); return }
    setPwStep('confirm_signup')
  }

  // ─── Handlers — magic link ────────────────────────────────

  const handleMagicLink = async (e: FormEvent) => {
    e.preventDefault()
    setMagicError(null)
    const em = magicEmail.trim().toLowerCase()
    if (!em || !em.includes('@')) { setMagicError('Digite um e-mail válido.'); return }
    setIsSending(true)
    const { error } = await sendMagicLink(em)
    setIsSending(false)
    if (error) { setMagicError(`Erro: ${error}`); return }
    setMagicStep('sent')
  }

  // ─── Loading ──────────────────────────────────────────────

  if (isLoading) return (
    <div style={{ ...s.container, padding: isMobile ? (isNarrow ? 14 : 16) : 24 }}>
      <div style={s.spinner} />
      <style>{spinnerCSS}</style>
    </div>
  )

  // ─── Render ───────────────────────────────────────────────

  return (
    <div style={{ ...s.container, padding: isMobile ? (isNarrow ? 14 : 16) : 24 }}>
      <style>{spinnerCSS + focusCSS}</style>

      <div style={{ ...s.card, padding: isMobile ? (isNarrow ? '24px 16px' : '28px 20px') : '36px 32px' }}>
        {/* Logo */}
        <div style={s.logoArea}>
          <img
            src="/logo-calcmaster.png"
            alt="CalcMaster"
            style={{ ...s.logoImage, width: isMobile ? (isNarrow ? 124 : 146) : 168 }}
          />
          <span style={{ ...s.brand, fontSize: isMobile ? (isNarrow ? 20 : 22) : 24 }}>
            Calc<span style={s.brandAccent}>Master</span>
          </span>
          <p style={s.tagline}>Calcule mais rápido que uma calculadora.</p>
        </div>

        {/* Tabs de método */}
        <div style={s.tabs}>
          <button
            style={{ ...s.tab, ...(method === 'password' ? s.tabActive : {}) }}
            onClick={() => { setMethod('password'); setPwError(null) }}
          >
            E-mail e senha
          </button>
          <button
            style={{ ...s.tab, ...(method === 'magic' ? s.tabActive : {}) }}
            onClick={() => { setMethod('magic'); setMagicError(null) }}
          >
            Link mágico
          </button>
        </div>

        {/* ── MÉTODO SENHA ── */}
        {method === 'password' && (
          <>
            {pwStep === 'confirm_signup' ? (
              <div style={s.centeredMsg}>
                <div style={s.bigIcon}>✉️</div>
                <h2 style={s.heading}>Verifique seu e-mail</h2>
                <p style={s.sub}>
                  Enviamos um link de confirmação para <strong style={{ color: '#F8F8FF' }}>{email}</strong>.
                  Após confirmar, faça login com sua senha.
                </p>
                <button style={s.linkBtn} onClick={() => setPwStep('signin')}>
                  Voltar para login
                </button>
              </div>
            ) : (
              <>
                <h1 style={s.heading}>
                  {pwStep === 'signin' ? 'Entrar' : 'Criar conta'}
                </h1>
                <p style={s.sub}>
                  {pwStep === 'signin'
                    ? 'Acesse sua conta com e-mail e senha.'
                    : 'Crie sua conta gratuitamente.'}
                </p>

                <form
                  onSubmit={pwStep === 'signin' ? handleSignIn : handleSignUp}
                  style={s.form}
                >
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
                    disabled={isBusy}
                    autoFocus
                  />
                  <PasswordInput
                    placeholder={pwStep === 'signin' ? 'Senha' : 'Criar senha (mín. 6 caracteres)'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    inputStyle={s.input}
                    autoComplete={pwStep === 'signin' ? 'current-password' : 'new-password'}
                    disabled={isBusy}
                  />
                  {pwStep === 'signup' && (
                    <PasswordInput
                      placeholder="Confirmar senha"
                      value={confirm}
                      onChange={e => setConfirm(e.target.value)}
                      inputStyle={s.input}
                      autoComplete="new-password"
                      disabled={isBusy}
                    />
                  )}

                  {pwError && <p style={s.error}>{pwError}</p>}

                  <button
                    type="submit"
                    disabled={isBusy}
                    style={{ ...s.btn, opacity: isBusy ? 0.6 : 1, cursor: isBusy ? 'not-allowed' : 'pointer' }}
                  >
                    {isBusy
                      ? 'Aguarde...'
                      : pwStep === 'signin' ? 'Entrar' : 'Criar conta'}
                  </button>
                </form>

                {pwStep === 'signin' && (
                  <div style={{ textAlign: 'right', marginTop: 4 }}>
                    <button style={s.linkBtn} onClick={() => navigate('/forgot-password')}>
                      Esqueci minha senha
                    </button>
                  </div>
                )}

                <div style={s.switchRow}>
                  {pwStep === 'signin' ? (
                    <>
                      <span style={s.switchText}>Não tem conta?</span>
                      <button style={s.linkBtn}
                        onClick={() => { setPwStep('signup'); setPwError(null); setPassword(''); setConfirm('') }}>
                        Criar conta
                      </button>
                    </>
                  ) : (
                    <>
                      <span style={s.switchText}>Já tem conta?</span>
                      <button style={s.linkBtn}
                        onClick={() => { setPwStep('signin'); setPwError(null); setPassword(''); setConfirm('') }}>
                        Entrar
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </>
        )}

        {/* ── MÉTODO MAGIC LINK ── */}
        {method === 'magic' && (
          <>
            {magicStep === 'sent' ? (
              <div style={s.centeredMsg}>
                <div style={s.bigIcon}>✉️</div>
                <h2 style={s.heading}>Verifique seu e-mail</h2>
                <p style={s.sub}>
                  Enviamos um link de acesso para{' '}
                  <strong style={{ color: '#F8F8FF' }}>{magicEmail}</strong>.
                  O link expira em 1 hora.
                </p>
                <p style={{ ...s.sub, fontSize: 13, color: '#6B7280' }}>
                  Não recebeu? Verifique o spam ou{' '}
                  <button style={s.linkBtn}
                    onClick={() => { setMagicStep('form'); setMagicEmail('') }}>
                    tente novamente
                  </button>.
                </p>
              </div>
            ) : (
              <>
                <h1 style={s.heading}>Acesso sem senha</h1>
                <p style={s.sub}>
                  Digite seu e-mail e enviaremos um link de acesso instantâneo.
                </p>

                <form onSubmit={handleMagicLink} style={s.form}>
                  <input
                    type="email"
                    placeholder="seu@email.com"
                    value={magicEmail}
                    onChange={e => setMagicEmail(e.target.value)}
                    style={s.input}
                    autoComplete="email"
                    inputMode="email"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    disabled={isSending}
                    autoFocus
                  />
                  {magicError && <p style={s.error}>{magicError}</p>}
                  <button
                    type="submit"
                    disabled={isSending || !magicEmail.trim()}
                    style={{
                      ...s.btn,
                      opacity: isSending || !magicEmail.trim() ? 0.6 : 1,
                      cursor:  isSending || !magicEmail.trim() ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {isSending ? 'Enviando...' : 'Enviar link de acesso'}
                  </button>
                </form>
              </>
            )}
          </>
        )}

        {/* Rodapé */}
        <p style={s.disclaimer}>
          Ao continuar, você concorda com os{' '}
          <span style={{ color: '#7C3AED' }}>Termos de Uso</span> e a{' '}
          <span style={{ color: '#7C3AED' }}>Política de Privacidade</span>.
        </p>
      </div>

      {/* Link de volta para landing */}
      <button style={s.backBtn} onClick={() => navigate('/')}>
        ← Voltar
      </button>
    </div>
  )
}

// ─── Utilitário: traduz erros do Supabase ────────────────────

function translateError(msg: string): string {
  if (msg.includes('Invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (msg.includes('Email not confirmed'))       return 'Confirme seu e-mail antes de entrar.'
  if (msg.includes('User already registered'))   return 'Este e-mail já possui conta. Faça login.'
  if (msg.includes('Password should be'))        return 'Senha deve ter ao menos 6 caracteres.'
  return msg
}

// ─── Estilos ─────────────────────────────────────────────────

const s: Record<string, CSSProperties> = {
  container: {
    minHeight: '100dvh',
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
    width: 168,
    maxWidth: '100%',
    height: 'auto',
    display: 'block',
    background: 'transparent',
    filter: 'drop-shadow(0 6px 18px rgba(124,58,237,0.28))',
  },
  brand: {
    fontSize: 24,
    fontWeight: 700,
    color: '#F8F8FF',
    fontFamily: '"Syne", system-ui, sans-serif',
    letterSpacing: '-0.5px',
    marginTop: 8,
    lineHeight: 1.1,
  },
  brandAccent: { color: '#A78BFA' },
  tagline: {
    color: '#9CA3AF',
    fontSize: 13,
    marginTop: 8,
  },
  tabs: {
    display: 'flex',
    background: '#0A0A0F',
    borderRadius: 10,
    padding: 4,
    marginBottom: 24,
    gap: 4,
  },
  tab: {
    flex: 1,
    padding: '8px 12px',
    borderRadius: 8,
    border: 'none',
    background: 'transparent',
    color: '#9CA3AF',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    fontFamily: 'inherit',
    transition: 'all 0.2s',
  },
  tabActive: {
    background: '#1A1A2E',
    color: '#A78BFA',
    fontWeight: 600,
  },
  heading: {
    color: '#F8F8FF',
    fontSize: 22,
    fontWeight: 600,
    margin: '0 0 6px',
    fontFamily: '"Space Grotesk", system-ui, sans-serif',
  },
  sub: {
    color: '#9CA3AF',
    fontSize: 13,
    lineHeight: 1.6,
    margin: '0 0 20px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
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
  error: {
    color: '#EF4444',
    fontSize: 13,
    margin: 0,
  },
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
    transition: 'all 0.2s',
    width: '100%',
  },
  switchRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
    justifyContent: 'center',
  },
  switchText: {
    color: '#9CA3AF',
    fontSize: 13,
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    color: '#A78BFA',
    cursor: 'pointer',
    fontSize: 13,
    padding: 0,
    fontFamily: 'inherit',
    textDecoration: 'underline',
  },
  disclaimer: {
    color: '#6B7280',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 20,
  },
  centeredMsg: {
    textAlign: 'center',
    padding: '8px 0',
  },
  bigIcon: {
    fontSize: 44,
    marginBottom: 12,
  },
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
    width: 40, height: 40, borderRadius: '50%',
    border: '3px solid rgba(124,58,237,0.2)',
    borderTopColor: '#7C3AED',
    animation: 'spin 0.8s linear infinite',
  },
}

const spinnerCSS = `@keyframes spin { to { transform: rotate(360deg); } }`
const focusCSS = `input:focus { border-color: rgba(124,58,237,0.6) !important; box-shadow: 0 0 0 3px rgba(124,58,237,0.15); }`

