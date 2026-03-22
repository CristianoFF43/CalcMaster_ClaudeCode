// ============================================================
// CalcMaster — CreatePasswordBanner
// Exibido uma vez para usuários que entraram via Magic Link
// e ainda não definiram uma senha.
// ============================================================

import { useState } from 'react'
import type { FormEvent, CSSProperties } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase } from '@/lib/supabase'
import PasswordInput from '@/components/ui/PasswordInput'
import type { User } from '@supabase/supabase-js'
import { useIsMobile } from '@/hooks/useIsMobile'

interface Props {
  user: User
}

const DISMISS_KEY = (id: string) => `calcmaster_pw_banner_dismissed_${id}`

function isDismissed(userId: string): boolean {
  try { return localStorage.getItem(DISMISS_KEY(userId)) === '1' } catch { return false }
}
function setDismissed(userId: string) {
  try { localStorage.setItem(DISMISS_KEY(userId), '1') } catch { /* noop */ }
}

/** Usuário já possui senha se: criou conta com password OU já definiu via updateUser */
function userHasPassword(user: User): boolean {
  // Supabase marca has_password = true após updateUser({ password })
  if (user.user_metadata?.has_password === true) return true
  // Identidade de provedor 'email' com senha existe quando criado por signUp
  const identities = user.identities ?? []
  return identities.some(i => i.provider === 'email' && i.identity_data?.email_verified)
    && Boolean(user.user_metadata?.has_password)
}

export default function CreatePasswordBanner({ user }: Props) {
  const isMobile = useIsMobile()
  const alreadyHasPassword = userHasPassword(user)
  const alreadyDismissed   = isDismissed(user.id)

  const [visible,  setVisible]  = useState(!alreadyHasPassword && !alreadyDismissed)
  const [password, setPassword] = useState('')
  const [confirm,  setConfirm]  = useState('')
  const [error,    setError]    = useState<string | null>(null)
  const [saving,   setSaving]   = useState(false)
  const [done,     setDone]     = useState(false)

  if (!visible) return null

  const dismiss = () => {
    setDismissed(user.id)
    setVisible(false)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 6) { setError('Senha deve ter ao menos 6 caracteres.'); return }
    if (password !== confirm) { setError('As senhas não coincidem.'); return }

    setSaving(true)
    const { error: err } = await supabase.auth.updateUser({
      password,
      data: { has_password: true },
    })
    setSaving(false)

    if (err) { setError(translateError(err.message)); return }

    setDone(true)
    setDismissed(user.id)
    setTimeout(() => setVisible(false), 2200)
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="pw-banner"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1,  y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          style={s.wrap}
        >
          {done ? (
            /* ── Estado de sucesso ── */
            <div style={s.successRow}>
              <span style={s.successIcon}>✓</span>
              <span style={s.successText}>Senha criada com sucesso! Você já pode entrar com e-mail e senha.</span>
            </div>
          ) : (
            /* ── Formulário ── */
          <form onSubmit={handleSubmit} style={s.form}>
            <div style={s.labelRow}>
              <span style={s.lockIcon}>🔑</span>
              <span style={{ ...s.label, fontSize: isMobile ? 15 : 14 }}>Crie uma senha para acessar mais facilmente</span>
            </div>

              <div style={{ ...s.fields, gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)' }}>
                {/* Email readonly */}
                <input
                  type="email"
                  value={user.email ?? ''}
                  readOnly
                  style={{ ...s.input, ...s.inputReadonly }}
                  tabIndex={-1}
                />
                <PasswordInput
                  placeholder="Nova senha (mín. 6 caracteres)"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  inputStyle={s.input}
                  autoComplete="new-password"
                  disabled={saving}
                />
                <PasswordInput
                  placeholder="Confirmar senha"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  inputStyle={s.input}
                  autoComplete="new-password"
                  disabled={saving}
                />
              </div>

              {error && <p style={s.error}>{error}</p>}

              <div style={{ ...s.actions, flexWrap: isMobile ? 'wrap' : 'nowrap', gap: isMobile ? 10 : 16 }}>
                <button
                  type="submit"
                  disabled={saving || !password || !confirm}
                  style={{
                    ...s.btn,
                    opacity: saving || !password || !confirm ? 0.55 : 1,
                    cursor:  saving || !password || !confirm ? 'not-allowed' : 'pointer',
                  }}
                >
                  {saving ? 'Salvando...' : 'Criar senha'}
                </button>
                <button type="button" onClick={dismiss} style={{ ...s.skipBtn, fontSize: isMobile ? 13 : 12 }}>
                  Agora não
                </button>
              </div>
            </form>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function translateError(msg: string): string {
  if (msg.includes('Password should be')) return 'Senha deve ter ao menos 6 caracteres.'
  if (msg.includes('same password'))      return 'A nova senha deve ser diferente da atual.'
  return msg
}

const s: Record<string, CSSProperties> = {
  wrap: {
    background: 'linear-gradient(135deg, rgba(124,58,237,0.08), rgba(124,58,237,0.04))',
    border: '1px solid rgba(124,58,237,0.25)',
    borderRadius: 14,
    padding: '16px 20px',
    marginBottom: 20,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  labelRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  lockIcon: { fontSize: 15 },
  label: {
    fontFamily: '"Outfit", system-ui, sans-serif',
    fontSize: 14,
    fontWeight: 600,
    color: '#E2D9F3',
  },
  fields: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 8,
  },
  input: {
    background: 'rgba(10,10,15,0.6)',
    border: '1px solid rgba(124,58,237,0.3)',
    borderRadius: 8,
    padding: '9px 12px',
    color: '#F8F8FF',
    fontSize: 13,
    fontFamily: 'inherit',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box' as const,
  },
  inputReadonly: {
    color: '#6B7280',
    cursor: 'default',
    userSelect: 'none' as const,
  },
  error: {
    color: '#EF4444',
    fontSize: 12,
    margin: 0,
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
  },
  btn: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF',
    border: 'none',
    borderRadius: 8,
    padding: '9px 20px',
    fontSize: 13,
    fontWeight: 600,
    fontFamily: 'inherit',
    transition: 'all 0.2s',
  },
  skipBtn: {
    background: 'none',
    border: 'none',
    color: '#6B7280',
    fontSize: 12,
    cursor: 'pointer',
    fontFamily: 'inherit',
    padding: 0,
    textDecoration: 'underline',
  },
  successRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  successIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
    borderRadius: '50%',
    background: 'rgba(16,185,129,0.2)',
    border: '1px solid rgba(16,185,129,0.4)',
    color: '#10B981',
    fontSize: 13,
    fontWeight: 700,
    flexShrink: 0,
  },
  successText: {
    fontFamily: '"Outfit", system-ui, sans-serif',
    fontSize: 13,
    color: '#10B981',
  },
}
