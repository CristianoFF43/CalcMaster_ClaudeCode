// ============================================================
// CalcMaster — PasswordInput
// Campo de senha com toggle de visibilidade (ícone de olho)
// ============================================================

import { useState } from 'react'
import type { InputHTMLAttributes, CSSProperties } from 'react'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  inputStyle?: CSSProperties
}

export default function PasswordInput({ inputStyle, style, autoComplete, autoCapitalize, autoCorrect, spellCheck, ...props }: Props) {
  const [visible, setVisible] = useState(false)

  return (
    <div style={{ position: 'relative', width: '100%', ...style }}>
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete ?? 'current-password'}
        autoCapitalize={autoCapitalize ?? 'off'}
        autoCorrect={autoCorrect ?? 'off'}
        spellCheck={spellCheck ?? false}
        style={{
          background: '#1A1A26',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 10,
          padding: '11px 40px 11px 14px',
          color: '#F8F8FF',
          fontSize: 15,
          fontFamily: 'inherit',
          outline: 'none',
          width: '100%',
          boxSizing: 'border-box',
          ...inputStyle,
          // paddingRight sempre reserva espaço para o ícone
          paddingRight: 40,
        }}
      />
      <button
        type="button"
        onClick={() => setVisible(v => !v)}
        tabIndex={-1}
        aria-label={visible ? 'Ocultar senha' : 'Exibir senha'}
        style={{
          position: 'absolute',
          right: 10,
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: 4,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: visible ? '#A78BFA' : '#4B5563',
          transition: 'color 0.15s',
        }}
      >
        {visible ? <EyeOpenIcon /> : <EyeClosedIcon />}
      </button>
    </div>
  )
}

/* ── SVG inline — sem dependência de lib de ícones ─────────── */

function EyeOpenIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function EyeClosedIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  )
}
