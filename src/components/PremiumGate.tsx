import type { ReactNode } from 'react'
import { Lock, Zap, Crown } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useSubscription } from '@/hooks/useSubscription'
import { useIsMobile } from '@/hooks/useIsMobile'

const CHECKOUT_MONTHLY = import.meta.env.VITE_CHECKOUT_URL_MONTHLY || 'https://pay.cakto.com.br/encsrnp_814929'
const CHECKOUT_ANNUAL  = import.meta.env.VITE_CHECKOUT_URL_ANNUAL  || 'https://pay.cakto.com.br/fpowadc'

interface PremiumGateProps {
  children: ReactNode
  /** Sobrescreve a mensagem de bloqueio */
  message?: string
}

export function PremiumGate({ children, message }: PremiumGateProps) {
  const { user } = useAuth()
  const { isPremium, isExpiringSoon, daysRemaining, loading } = useSubscription()
  const isMobile  = useIsMobile()
  const isNarrow  = useIsMobile(430)

  if (loading) return null

  if (isPremium) {
    return (
      <>
        {isExpiringSoon && daysRemaining !== null && (
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            margin: isMobile ? '0 0 16px' : '0 0 20px',
            padding: isMobile ? '10px 14px' : '12px 16px',
            borderRadius: 10,
            border: '1px solid rgba(234,179,8,0.3)',
            background: 'rgba(234,179,8,0.08)',
            fontSize: isMobile ? 13 : 14,
            color: '#fde047',
            lineHeight: 1.5,
          }}>
            <Crown size={isNarrow ? 14 : 16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Sua assinatura expira em{' '}
              <strong>{daysRemaining} {daysRemaining === 1 ? 'dia' : 'dias'}</strong>.{' '}
              <a
                href={CHECKOUT_MONTHLY}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#fde047', textDecoration: 'underline' }}
              >
                Renovar agora
              </a>
            </span>
          </div>
        )}
        {children}
      </>
    )
  }

  // Passa email como query param para pré-preencher o checkout da Cakto
  const emailParam = user?.email ? `?email=${encodeURIComponent(user.email)}` : ''
  const urlMonthly = `${CHECKOUT_MONTHLY}${emailParam}`
  const urlAnnual  = `${CHECKOUT_ANNUAL}${emailParam}`

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: isMobile ? '55vh' : '60vh',
      padding: isNarrow ? '24px 16px' : isMobile ? '32px 24px' : '48px 32px',
      textAlign: 'center',
    }}>
      {/* Ícone */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: isNarrow ? 68 : 80,
        height: isNarrow ? 68 : 80,
        borderRadius: '50%',
        background: 'rgba(124,58,237,0.1)',
        border: '1px solid rgba(124,58,237,0.3)',
        marginBottom: isMobile ? 20 : 24,
        flexShrink: 0,
      }}>
        <Lock size={isNarrow ? 28 : 34} color="#a78bfa" />
      </div>

      {/* Título */}
      <h2 style={{
        fontSize: isNarrow ? 20 : isMobile ? 22 : 26,
        fontWeight: 700,
        color: '#F8F8FF',
        margin: 0,
        marginBottom: isNarrow ? 10 : 12,
        fontFamily: '"Syne", system-ui, sans-serif',
      }}>
        Conteúdo Premium
      </h2>

      {/* Descrição */}
      <p style={{
        fontSize: isNarrow ? 13 : isMobile ? 14 : 15,
        color: '#9CA3AF',
        maxWidth: isNarrow ? 280 : 360,
        lineHeight: 1.65,
        margin: 0,
        marginBottom: isMobile ? 28 : 36,
      }}>
        {message ?? 'Este módulo é exclusivo para assinantes. Desbloqueie agora e domine o cálculo mental com o Método Trachtenberg e a Matemática Védica.'}
      </p>

      {/* Botões */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: isMobile ? 10 : 12,
        width: '100%',
        maxWidth: isNarrow ? 300 : isMobile ? 340 : 420,
      }}>
        <a
          href={urlMonthly}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderRadius: 12,
            background: '#7C3AED',
            color: '#fff',
            fontWeight: 700,
            fontSize: isNarrow ? 14 : 15,
            fontFamily: '"Outfit", system-ui, sans-serif',
            padding: isMobile ? '14px 16px' : '13px 20px',
            textDecoration: 'none',
            // Toque confortável em mobile (mín. 48px)
            minHeight: 48,
            transition: 'background 0.15s',
          }}
        >
          <Zap size={isNarrow ? 16 : 18} />
          Mensal — R$ 19,90
        </a>

        <a
          href={urlAnnual}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #EAB308, #F97316)',
            color: '#fff',
            fontWeight: 700,
            fontSize: isNarrow ? 14 : 15,
            fontFamily: '"Outfit", system-ui, sans-serif',
            padding: isMobile ? '14px 16px' : '13px 20px',
            textDecoration: 'none',
            minHeight: 48,
            transition: 'opacity 0.15s',
          }}
        >
          <Crown size={isNarrow ? 16 : 18} />
          Anual — R$ 97,90 ✨
        </a>
      </div>

      {/* Rodapé */}
      <p style={{
        marginTop: isMobile ? 14 : 16,
        fontSize: isNarrow ? 11 : 12,
        color: '#6B7280',
        lineHeight: 1.5,
      }}>
        Melhor custo-benefício: plano anual equivale a R$ 8,16/mês
      </p>
    </div>
  )
}
