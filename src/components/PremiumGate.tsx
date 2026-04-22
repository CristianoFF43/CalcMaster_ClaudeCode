import type { ReactNode } from 'react'
import { Lock, Zap, Crown } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useSubscription } from '@/hooks/useSubscription'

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

  if (loading) return null

  if (isPremium) {
    return (
      <>
        {isExpiringSoon && daysRemaining !== null && (
          <div className="mb-4 rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-300 flex items-center gap-2">
            <Crown size={16} className="shrink-0" />
            Sua assinatura expira em <strong>{daysRemaining} {daysRemaining === 1 ? 'dia' : 'dias'}</strong>.{' '}
            <a
              href={CHECKOUT_MONTHLY}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-yellow-200"
            >
              Renovar agora
            </a>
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
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
      <div className="mb-6 flex items-center justify-center w-20 h-20 rounded-full bg-purple-500/10 border border-purple-500/30">
        <Lock size={36} className="text-purple-400" />
      </div>

      <h2 className="text-2xl font-bold text-white mb-3">Conteúdo Premium</h2>
      <p className="text-gray-400 max-w-sm mb-8 leading-relaxed">
        {message ?? 'Este módulo é exclusivo para assinantes. Desbloqueie agora e domine o cálculo mental com o Método Trachtenberg e a Matemática Védica.'}
      </p>

      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
        <a
          href={urlMonthly}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold py-3 px-4 transition-colors"
        >
          <Zap size={18} />
          Mensal — R$ 19,90
        </a>

        <a
          href={urlAnnual}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-white font-semibold py-3 px-4 transition-colors"
        >
          <Crown size={18} />
          Anual — R$ 97,90 ✨
        </a>
      </div>

      <p className="mt-4 text-xs text-gray-500">
        Melhor custo-benefício: plano anual equivale a R$ 8,16/mês
      </p>
    </div>
  )
}
