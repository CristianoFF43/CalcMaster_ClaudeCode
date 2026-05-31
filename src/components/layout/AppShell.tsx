// ============================================================
// CalcMaster — AppShell
// Desktop: sidebar lateral | Mobile: bottom navigation bar
// ============================================================

import { NavLink, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'
import { useStreak } from '@/hooks/useStreak'
import { useXP } from '@/hooks/useXP'
import { useIsMobile } from '@/hooks/useIsMobile'

interface AppShellProps { children: React.ReactNode }

const NAV_ITEMS = [
  { to: '/dashboard',    icon: '⬡', label: 'Início'     },
  { to: '/skill-tree',   icon: '◈', label: 'Mapa'       },
  { to: '/review',       icon: '↺', label: 'Revisão'    },
  { to: '/ranking',      icon: '🏆', label: 'Ranking'   },
  { to: '/achievements', icon: '◆', label: 'Conquistas' },
  { to: '/profile',      icon: '◉', label: 'Perfil'     },
]

export default function AppShell({ children }: AppShellProps) {
  const { user, signOut, plan, isAdmin } = useAuth()
  const streak   = useStreak(user?.id)
  const xp       = useXP(user?.id)
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)

  return (
    <div style={{ display: 'flex', minHeight: '100dvh', background: '#0A0A0F', color: '#F8F8FF', fontFamily: '"Outfit", system-ui, sans-serif' }}>

      {/* ── Sidebar (desktop only) ── */}
      {!isMobile && (
        <aside style={styles.sidebar}>
          {/* Logo */}
          <div style={styles.logo} onClick={() => navigate('/dashboard')}>
            <img
              src="/logo-calcmaster.png"
              alt="CalcMaster"
              style={styles.logoImage}
            />
          </div>

          {/* XP mini bar */}
          <div style={styles.xpMini}>
            <div style={styles.xpMiniHeader}>
              <span style={styles.xpLevel}>Nv.{xp.level}</span>
              <span style={styles.xpTitle}>{xp.levelTitle}</span>
              <span style={styles.xpTotal}>{xp.total.toLocaleString('pt-BR')} XP</span>
            </div>
            <div style={styles.xpBarTrack}>
              <motion.div
                style={styles.xpBarFill}
                initial={{ width: 0 }}
                animate={{ width: `${xp.progressPercent}%` }}
                transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
              />
            </div>
          </div>

          {/* Nav links */}
          <nav style={styles.nav}>
            {NAV_ITEMS.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                style={({ isActive }) => ({
                  ...styles.navItem,
                  ...(isActive ? styles.navItemActive : {}),
                })}
              >
                {({ isActive }) => (
                  <>
                    <span style={styles.navIcon}>{item.icon}</span>
                    <span style={styles.navLabel}>{item.label}</span>
                    {isActive && (
                      <motion.div style={styles.navActiveBar} layoutId="nav-active" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {plan === 'started' && !isAdmin && (
            <button
              className="upgrade-pulse"
              onClick={() => navigate('/upgrade')}
              style={styles.sidebarUpgradeBtn}
            >
              Upgrade →
            </button>
          )}

          {/* Streak */}
          <div style={styles.streakWidget}>
            <span style={styles.streakFire} className="fire-icon">🔥</span>
            <div>
              <div style={styles.streakCount}>{streak.current}</div>
              <div style={styles.streakLabel}>dias seguidos</div>
            </div>
            {streak.multiplier > 1 && (
              <div style={styles.multiplierBadge}>{streak.multiplier}×</div>
            )}
          </div>

          {/* Sign out */}
          <button
            onClick={async () => { await signOut(); navigate('/login') }}
            style={styles.signOutBtn}
          >
            Sair
          </button>
        </aside>
      )}

      {/* ── Main content ── */}
      <main style={{ flex: 1, overflow: 'auto', minHeight: '100dvh', paddingBottom: isMobile ? `calc(${isNarrow ? 112 : 102}px + env(safe-area-inset-bottom))` : 0 }}>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          style={{ height: '100%' }}
        >
          {children}
        </motion.div>
      </main>

      {/* ── Bottom nav (mobile only) ── */}
      {isMobile && (
        <nav style={{ ...styles.mobileNav, minHeight: isNarrow ? 84 : 78 }}>
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              style={({ isActive }) => ({
                ...styles.mobileNavItem,
                ...(isActive ? styles.mobileNavItemActive : {}),
              })}
            >
              <span style={{ fontSize: isNarrow ? 25 : 24, lineHeight: 1 }}>{item.icon}</span>
              <span style={{ fontSize: isNarrow ? 12 : 11.5, marginTop: 4, lineHeight: 1.1, fontWeight: 500 }}>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  sidebar: {
    width: 220, minWidth: 220,
    background: '#0D0D16',
    borderRight: '1px solid rgba(255,255,255,0.06)',
    display: 'flex', flexDirection: 'column',
    padding: '24px 0',
    position: 'sticky', top: 0,
    height: '100dvh', gap: 8,
  },
  logo: {
    display: 'flex', alignItems: 'center',
    padding: '0 20px 20px', cursor: 'pointer',
    borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: 8,
  },
  logoImage: {
    width: 132,
    maxWidth: '100%',
    height: 'auto',
    display: 'block',
    background: 'transparent',
  },
  xpMini: { padding: '0 20px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: 8 },
  xpMiniHeader: { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 },
  xpLevel: { fontFamily: '"DM Mono", monospace', fontSize: 11, fontWeight: 500, color: '#7C3AED', background: 'rgba(124,58,237,0.12)', padding: '2px 6px', borderRadius: 4 },
  xpTitle: { fontSize: 11, color: '#9CA3AF', flex: 1 },
  xpTotal: { fontFamily: '"DM Mono", monospace', fontSize: 11, color: '#F8F8FF' },
  xpBarTrack: { height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden' },
  xpBarFill: { height: '100%', background: 'linear-gradient(90deg, #7C3AED, #A855F7)', borderRadius: 2, boxShadow: '0 0 8px rgba(124,58,237,0.6)' },
  nav: { display: 'flex', flexDirection: 'column', gap: 2, padding: '0 12px', flex: 1 },
  navItem: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '10px 12px', borderRadius: 10,
    color: '#6B7280', textDecoration: 'none',
    fontSize: 14, fontWeight: 500,
    transition: 'all 0.15s ease', position: 'relative',
  },
  navItemActive: { color: '#F8F8FF', background: 'rgba(124,58,237,0.12)' },
  navIcon: { fontSize: 16, width: 20, textAlign: 'center' },
  navLabel: {},
  navActiveBar: {
    position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)',
    width: 3, height: 20,
    background: '#7C3AED', borderRadius: '0 2px 2px 0',
  },
  sidebarUpgradeBtn: {
    margin: '8px 12px 6px',
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    border: '1px solid rgba(167,139,250,0.45)',
    borderRadius: 9,
    color: '#F8F8FF',
    fontSize: 13,
    fontWeight: 700,
    padding: '8px 11px',
    cursor: 'pointer',
    fontFamily: '"Outfit", system-ui, sans-serif',
    letterSpacing: '0.01em',
    boxShadow: '0 0 12px rgba(124,58,237,0.28)',
  },
  streakWidget: {
    margin: '8px 12px',
    background: 'rgba(245,158,11,0.08)',
    border: '1px solid rgba(245,158,11,0.2)',
    borderRadius: 12, padding: '12px 14px',
    display: 'flex', alignItems: 'center', gap: 10,
  },
  streakFire: { fontSize: 24, lineHeight: 1 },
  streakCount: { fontFamily: '"Syne", system-ui, sans-serif', fontSize: 20, fontWeight: 700, color: '#F59E0B', lineHeight: 1 },
  streakLabel: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  multiplierBadge: { marginLeft: 'auto', background: 'rgba(245,158,11,0.2)', color: '#F59E0B', fontFamily: '"DM Mono", monospace', fontSize: 12, fontWeight: 500, padding: '3px 8px', borderRadius: 6 },
  signOutBtn: {
    margin: '8px 12px 0',
    background: 'none', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 8, color: '#6B7280', fontSize: 13,
    padding: '8px 12px', cursor: 'pointer',
    transition: 'all 0.15s', fontFamily: 'inherit',
  },

  // ── Mobile bottom nav ──
  mobileNav: {
    position: 'fixed', bottom: 0, left: 0, right: 0,
    background: 'rgba(13,13,22,0.96)',
    borderTop: '1px solid rgba(255,255,255,0.1)',
    display: 'flex', zIndex: 100,
    minHeight: 78,
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    paddingBottom: 'env(safe-area-inset-bottom)',
  },
  mobileNavItem: {
    flex: 1, display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    padding: '12px 5px 11px', color: '#9CA3AF',
    textDecoration: 'none', gap: 3,
    minHeight: 74,
  },
  mobileNavItemActive: { color: '#C4B5FD' },
}

