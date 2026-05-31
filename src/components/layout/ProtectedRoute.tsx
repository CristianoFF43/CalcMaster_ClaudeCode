// ============================================================
// CalcMaster — Proteção de rotas
// ============================================================

import { Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'

interface ProtectedRouteProps {
  children: React.ReactNode
  requirePremium?: boolean
  requireAdmin?: boolean
}

const Spinner = () => (
  <div style={{
    minHeight: '100dvh', background: '#0A0A0F',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  }}>
    <div style={{
      width: 36, height: 36, borderRadius: '50%',
      border: '3px solid rgba(124,58,237,0.2)',
      borderTopColor: '#7C3AED',
      animation: 'spin 0.8s linear infinite',
    }} />
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
)

export default function ProtectedRoute({
  children,
  requirePremium = false,
  requireAdmin   = false,
}: ProtectedRouteProps) {
  const { user, plan, isAdmin, isReady, refreshProfile } = useAuth()

  // Para rotas admin: faz um refresh explícito antes de decidir redirecionar.
  // Necessário quando a role foi inserida após o login (sessão já estava ativa).
  const [adminChecked, setAdminChecked] = useState(!requireAdmin)

  useEffect(() => {
    if (!requireAdmin || adminChecked) return
    if (!isReady) return
    if (!user) { setAdminChecked(true); return }  // não autenticado: não tenta refresh

    // Se já é admin, marca como verificado imediatamente
    if (isAdmin) { setAdminChecked(true); return }

    // Re-query do perfil antes de decidir redirecionar
    refreshProfile().finally(() => setAdminChecked(true))
  }, [requireAdmin, isReady, isAdmin, adminChecked, user, refreshProfile])

  // Aguarda verificação inicial
  if (!isReady) return <Spinner />

  // Aguarda o admin check extra
  if (requireAdmin && !adminChecked) return <Spinner />

  // Não autenticado
  if (!user) return <Navigate to="/login" replace />

  // Requer admin
  if (requireAdmin && !isAdmin) return <Navigate to="/dashboard" replace />

  // Requer premium — redireciona para paywall
  if (requirePremium && plan === 'started' && !isAdmin) {
    return <Navigate to="/upgrade" replace />
  }

  return <>{children}</>
}
