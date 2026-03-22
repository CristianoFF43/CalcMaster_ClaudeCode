// ============================================================
// CalcMaster — Admin Shell (ETAPA 8)
// Sidebar nav + nested routes for admin tabs
// ============================================================

import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'
import UsersTab   from './tabs/UsersTab'
import AcessosTab  from './tabs/AcessosTab'
import PlanosTab   from './tabs/PlanosTab'
import ContentTab  from './tabs/ContentTab'
import AuditTab    from './tabs/AuditTab'

const NAV_ITEMS = [
  { label: 'Usuários', path: '/admin/users',   icon: '◉' },
  { label: 'Acessos',  path: '/admin/acessos', icon: '🔑' },
  { label: 'Planos',   path: '/admin/planos',  icon: '★' },
  { label: 'Conteúdo', path: '/admin/content', icon: '◈' },
  { label: 'Logs',     path: '/admin/logs',    icon: '≡' },
]

export default function AdminPage() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const { signOut, user } = useAuth()

  const handleSignOut = async () => { await signOut(); navigate('/login') }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0A0A0F' }}>
      {/* ── Sidebar ── */}
      <aside style={{
        width: 240,
        background: '#12121A',
        borderRight: '1px solid rgba(255,255,255,0.08)',
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 0',
        flexShrink: 0,
      }}>
        <div style={{ padding: '0 20px 24px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <p style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 11, color: '#7C3AED', letterSpacing: 2, textTransform: 'uppercase', margin: '0 0 4px' }}>
            CalcMaster
          </p>
          <h2 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 18, color: '#F8F8FF', margin: '0 0 14px', fontWeight: 700 }}>
            Admin
          </h2>
          <button
            onClick={() => navigate('/dashboard')}
            style={{
              display: 'flex', alignItems: 'center', gap: 7,
              width: '100%', padding: '8px 10px',
              background: 'rgba(124,58,237,0.1)',
              border: '1px solid rgba(124,58,237,0.3)',
              borderRadius: 8, cursor: 'pointer',
              color: '#A78BFA',
              fontFamily: '"Outfit", system-ui, sans-serif',
              fontSize: 13, fontWeight: 600,
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(124,58,237,0.2)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(124,58,237,0.1)')}
          >
            ← Dashboard
          </button>
        </div>

        <nav style={{ flex: 1, padding: '16px 12px' }}>
          {NAV_ITEMS.map(item => {
            const active = location.pathname.startsWith(item.path)
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  width: '100%',
                  textAlign: 'left',
                  padding: '10px 12px',
                  marginBottom: 4,
                  background: active ? 'rgba(124,58,237,0.18)' : 'transparent',
                  border: active ? '1px solid rgba(124,58,237,0.4)' : '1px solid transparent',
                  borderRadius: 8,
                  color: active ? '#F8F8FF' : '#9CA3AF',
                  fontFamily: '"Outfit", system-ui, sans-serif',
                  fontSize: 14,
                  fontWeight: active ? 600 : 400,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <span style={{ fontSize: 13, opacity: 0.7 }}>{item.icon}</span>
                {item.label}
              </button>
            )
          })}
        </nav>

        <div style={{ padding: '16px 12px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <button
            onClick={handleSignOut}
            style={{
              display: 'block',
              width: '100%',
              padding: '10px 12px',
              background: 'transparent',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 8,
              color: '#EF4444',
              fontFamily: '"Outfit", system-ui, sans-serif',
              fontSize: 14,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            Sair
          </button>
        </div>
      </aside>

      {/* ── Main content ── */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header */}
        <header style={{
          height: 64,
          background: '#12121A',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 32px',
          flexShrink: 0,
        }}>
          <h1 style={{
            fontFamily: '"Syne", system-ui, sans-serif',
            fontSize: 20,
            color: '#F8F8FF',
            margin: 0,
            fontWeight: 700,
          }}>
            CalcMaster Admin
          </h1>
        </header>

        {/* Tab content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 32 }}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
            <Routes>
              <Route index element={<Navigate to="users" replace />} />
              <Route path="users"   element={<UsersTab />} />
              <Route path="acessos" element={<AcessosTab />} />
              <Route path="planos"  element={<PlanosTab />} />
              <Route path="content" element={<ContentTab />} />
              <Route path="logs"    element={<AuditTab />} />
            </Routes>
          </motion.div>
        </div>
      </main>
    </div>
  )
}
