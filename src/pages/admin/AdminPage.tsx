import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, FileText, KeyRound, LogOut, Shield, Sparkles, UserCircle2, Users } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useIsMobile } from '@/hooks/useIsMobile'
import UsersTab from './tabs/UsersTab'
import AcessosTab from './tabs/AcessosTab'
import PlanosTab from './tabs/PlanosTab'
import ContentTab from './tabs/ContentTab'
import AuditTab from './tabs/AuditTab'

const NAV_ITEMS = [
  {
    label: 'Usuarios',
    path: '/admin/users',
    description: 'Contas, roles e convites',
    icon: Users,
  },
  {
    label: 'Acessos',
    path: '/admin/acessos',
    description: 'Assinaturas e liberacoes',
    icon: KeyRound,
  },
  {
    label: 'Planos',
    path: '/admin/planos',
    description: 'Distribuicao e upgrades',
    icon: Sparkles,
  },
  {
    label: 'Conteudo',
    path: '/admin/content',
    description: 'Modulos, planos e publicacao',
    icon: FileText,
  },
  {
    label: 'Logs',
    path: '/admin/logs',
    description: 'Auditoria do sistema',
    icon: Shield,
  },
]

export default function AdminPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signOut, user } = useAuth()
  const isMobile = useIsMobile(768)
  const isTablet = useIsMobile(1180)
  const adminEmail = user?.email ?? ''
  const adminInitial = adminEmail ? adminEmail.charAt(0).toUpperCase() : 'A'

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div style={{ minHeight: '100dvh', background: '#0A0A0F', color: '#F8F8FF' }}>
      <div
        style={{
          display: isTablet ? 'block' : 'grid',
          gridTemplateColumns: isTablet ? undefined : '272px minmax(0, 1fr)',
          minHeight: '100dvh',
        }}
      >
        <aside
          style={{
            position: 'sticky',
            top: 0,
            alignSelf: 'start',
            zIndex: 20,
            background: 'rgba(10,10,15,0.94)',
            backdropFilter: 'blur(16px)',
            borderRight: isTablet ? 'none' : '1px solid rgba(255,255,255,0.08)',
            borderBottom: isTablet ? '1px solid rgba(255,255,255,0.08)' : 'none',
            height: isTablet ? 'auto' : '100dvh',
            maxHeight: '100dvh',
            overflowY: isTablet ? 'visible' : 'auto',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              padding: isMobile ? '14px 14px 12px' : isTablet ? '16px 18px 14px' : '22px 18px 18px',
              display: 'flex',
              flexDirection: isTablet ? 'column' : 'column',
              gap: 16,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                minWidth: 0,
              }}
            >
              <div
                style={{
                  width: isMobile ? 44 : 52,
                  height: isMobile ? 44 : 52,
                  borderRadius: 14,
                  background: 'linear-gradient(180deg, rgba(124,58,237,0.22), rgba(124,58,237,0.06))',
                  border: '1px solid rgba(124,58,237,0.28)',
                  display: 'grid',
                  placeItems: 'center',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                <img
                  src="/logo-calcmaster.png"
                  alt="CalcMaster"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontFamily: '"Syne", system-ui, sans-serif',
                    fontSize: isMobile ? 18 : 20,
                    fontWeight: 700,
                    lineHeight: 1.05,
                  }}
                >
                  CalcMaster Admin
                </div>
                <div
                  style={{
                    marginTop: 4,
                    fontSize: 12,
                    color: '#9CA3AF',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  Painel operacional e de governanca
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                gap: 10,
                flexWrap: isMobile ? 'wrap' : 'nowrap',
              }}
            >
              <button
                onClick={() => navigate('/dashboard')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 12px',
                  background: 'rgba(124,58,237,0.14)',
                  border: '1px solid rgba(124,58,237,0.3)',
                  borderRadius: 12,
                  color: '#C4B5FD',
                  fontFamily: '"Outfit", system-ui, sans-serif',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <ArrowLeft size={15} />
                Dashboard
              </button>

              {isTablet && (
                <button
                  onClick={handleSignOut}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 12px',
                    background: 'transparent',
                    border: '1px solid rgba(239,68,68,0.24)',
                    borderRadius: 12,
                    color: '#F87171',
                    fontFamily: '"Outfit", system-ui, sans-serif',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <LogOut size={15} />
                  Sair
                </button>
              )}
            </div>
          </div>

          {adminEmail && (
            <div
              style={{
                margin: isTablet ? '0 14px 12px' : '0 14px 14px',
                padding: '12px 14px',
                borderRadius: 14,
                border: '1px solid rgba(124,58,237,0.22)',
                background: 'linear-gradient(180deg, rgba(124,58,237,0.10), rgba(124,58,237,0.02))',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                minWidth: 0,
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: 'rgba(124,58,237,0.22)',
                  border: '1px solid rgba(124,58,237,0.32)',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#C4B5FD',
                  fontWeight: 700,
                  flexShrink: 0,
                  fontFamily: '"Outfit", system-ui, sans-serif',
                }}
              >
                {adminInitial}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                  <UserCircle2 size={12} color="#A78BFA" />
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#A78BFA', textTransform: 'uppercase', letterSpacing: 1 }}>
                    Logado como
                  </span>
                </div>
                <div
                  title={adminEmail}
                  style={{
                    fontFamily: '"DM Mono", monospace',
                    fontSize: 12,
                    color: '#F8F8FF',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {adminEmail}
                </div>
              </div>
            </div>
          )}

          <nav
            style={{
              display: 'flex',
              flexDirection: isTablet ? 'row' : 'column',
              gap: 10,
              padding: isTablet ? '0 14px 14px' : '0 14px 14px',
              overflowX: isTablet ? 'auto' : 'visible',
            }}
          >
            {NAV_ITEMS.map(item => {
              const active = location.pathname.startsWith(item.path)
              const Icon = item.icon

              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    minWidth: isTablet ? 220 : 'auto',
                    width: isTablet ? 'auto' : '100%',
                    textAlign: 'left',
                    padding: isTablet ? '12px 14px' : '13px 14px',
                    borderRadius: 16,
                    border: active ? '1px solid rgba(124,58,237,0.4)' : '1px solid rgba(255,255,255,0.06)',
                    background: active ? 'linear-gradient(180deg, rgba(124,58,237,0.2), rgba(124,58,237,0.08))' : 'rgba(255,255,255,0.02)',
                    color: active ? '#F8F8FF' : '#C0C4D1',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 12,
                      background: active ? 'rgba(124,58,237,0.24)' : 'rgba(255,255,255,0.04)',
                      border: active ? '1px solid rgba(124,58,237,0.28)' : '1px solid rgba(255,255,255,0.05)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={16} />
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{item.label}</div>
                    <div
                      style={{
                        fontSize: 11,
                        color: active ? '#C4B5FD' : '#7C8295',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.description}
                    </div>
                  </div>
                </button>
              )
            })}
          </nav>

          {!isTablet && (
            <div style={{ padding: '12px 14px 18px', marginTop: 'auto' }}>
              <button
                onClick={handleSignOut}
                style={{
                  display: 'inline-flex',
                  width: '100%',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '12px 14px',
                  background: 'transparent',
                  border: '1px solid rgba(239,68,68,0.24)',
                  borderRadius: 14,
                  color: '#F87171',
                  fontFamily: '"Outfit", system-ui, sans-serif',
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <LogOut size={15} />
                Sair
              </button>
            </div>
          )}
        </aside>

        <main style={{ minWidth: 0 }}>
          <div
            style={{
              maxWidth: 1540,
              margin: '0 auto',
              padding: isMobile ? 14 : isTablet ? 18 : 28,
            }}
          >
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
            >
              <Routes>
                <Route index element={<Navigate to="users" replace />} />
                <Route path="users" element={<UsersTab />} />
                <Route path="acessos" element={<AcessosTab />} />
                <Route path="planos" element={<PlanosTab />} />
                <Route path="content" element={<ContentTab />} />
                <Route path="logs" element={<AuditTab />} />
              </Routes>
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  )
}
