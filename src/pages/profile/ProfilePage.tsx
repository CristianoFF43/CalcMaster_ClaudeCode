// ============================================================
// CalcMaster — ProfilePage
// Perfil, estatísticas e configurações do usuário
// ============================================================

import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useXP } from '@/hooks/useXP'
import { useStreak } from '@/hooks/useStreak'
import { useAchievements } from '@/hooks/useAchievements'
import { useProgress } from '@/hooks/useProgress'
import { useIsMobile } from '@/hooks/useIsMobile'
import AppShell from '@/components/layout/AppShell'

const CATEGORY_ICONS: Record<string, string> = {
  streak: '🔥', xp: '⚡', speed: '⚡', accuracy: '🎯',
  completion: '✓', special: '★', technique: '◈',
}

export default function ProfilePage() {
  const { user, plan, signOut } = useAuth()
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)
  const handleSignOut = async () => { await signOut(); navigate('/login') }
  const xp    = useXP(user?.id)
  const streak = useStreak(user?.id)
  const { unlocked: unlockedArr, all: allAchievements } = useAchievements(user?.id)
  const unlockedIds = unlockedArr.map(a => a.id)
  const { progress } = useProgress(user?.id)
  const navigate = useNavigate()

  const completedModules  = progress.filter(p => p.status === 'completed' || p.status === 'mastered').length
  const masteredModules   = progress.filter(p => p.status === 'mastered').length
  const avgAccuracy       = progress.length > 0
    ? Math.round(progress.reduce((s, p) => s + p.accuracy, 0) / progress.length)
    : 0

  const avatarLetter = user?.email?.[0]?.toUpperCase() ?? '?'

  const stats = [
    { label: 'Nível',           value: `${xp.level}`,       sub: xp.levelTitle,    color: '#7C3AED' },
    { label: 'XP Total',        value: xp.total.toLocaleString('pt-BR'), sub: 'pontos',  color: '#A855F7' },
    { label: 'Streak',          value: `${streak.current}`, sub: 'dias',           color: '#F59E0B' },
    { label: 'Módulos',         value: `${completedModules}`, sub: 'completos',    color: '#10B981' },
    { label: 'Dominados',       value: `${masteredModules}`, sub: 'módulos',       color: '#6EE7B7' },
    { label: 'Precisão Média',  value: `${avgAccuracy}%`,   sub: 'geral',         color: '#60A5FA' },
  ]

  return (
    <AppShell>
      <div style={{ ...styles.root, paddingBottom: isMobile ? (isNarrow ? 112 : 100) : 56 }}>
        {/* Header */}
        <div style={{ ...styles.header, padding: isMobile ? (isNarrow ? '14px 14px' : '16px 16px') : '24px 32px' }}>
          <button onClick={() => navigate('/dashboard')} style={styles.backBtn}>← Início</button>
          <h1 style={{ ...styles.title, fontSize: isMobile ? 22 : 26 }}>Perfil</h1>
        </div>

        <div style={{ ...styles.body, padding: isMobile ? (isNarrow ? '16px 14px' : '18px 16px') : '28px 32px' }}>
          {/* Avatar + info */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              ...styles.profileCard,
              flexWrap: isMobile ? 'wrap' : 'nowrap',
              alignItems: isMobile ? 'flex-start' : 'center',
              gap: isMobile ? 12 : 16,
              padding: isMobile ? '16px 16px' : '20px 24px',
            }}
          >
            <div style={styles.avatar}>{avatarLetter}</div>
            <div style={{ ...styles.profileInfo, minWidth: 0 }}>
              <div style={styles.email}>{user?.email}</div>
              <div style={styles.planBadge} data-plan={plan}>
                {plan === 'plus' ? '★ Plus' : plan === 'pro' ? '◈ Pro' : '○ Iniciante'}
              </div>
            </div>
            {plan === 'started' && (
              <motion.button
                className="upgrade-pulse"
                style={{
                  ...styles.upgradeBtn,
                  width: isMobile ? '100%' : 'auto',
                  maxWidth: '100%',
                  marginTop: isMobile ? 4 : 0,
                  justifyContent: 'center',
                }}
                onClick={() => navigate('/upgrade')}
                whileHover={{ boxShadow: '0 0 20px rgba(124,58,237,0.5)' }}
                whileTap={{ scale: 0.96 }}
                animate={{
                  scale: [1, 1.03, 1],
                }}
                transition={{
                  duration: 2.2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                Upgrade →
              </motion.button>
            )}
          </motion.div>

          {/* XP progress */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            style={styles.xpCard}
          >
            <div style={{ ...styles.xpHeader, flexWrap: isMobile ? 'wrap' : 'nowrap', rowGap: 6 }}>
              <span style={styles.xpLevel}>Nv.{xp.level}</span>
              <span style={styles.xpTitle}>{xp.levelTitle}</span>
              <span style={{ ...styles.xpToNext, fontSize: isMobile ? 12 : 11 }}>
                {xp.xpNeededForNext.toLocaleString('pt-BR')} XP até o próximo nível
              </span>
            </div>
            <div style={styles.xpBarTrack}>
              <motion.div
                style={styles.xpBarFill}
                initial={{ width: 0 }}
                animate={{ width: `${xp.progressPercent}%` }}
                transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
              />
            </div>
            <div style={styles.xpValues}>
              <span>{xp.xpInCurrentLevel.toLocaleString('pt-BR')} XP</span>
              <span style={styles.xpMax}>{(xp.xpInCurrentLevel + xp.xpNeededForNext).toLocaleString('pt-BR')} XP</span>
            </div>
          </motion.div>

          {/* Stats grid */}
          <div style={{ ...styles.statsGrid, gridTemplateColumns: isMobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(3, 1fr)' }}>
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 + i * 0.05 }}
                style={styles.statCard}
              >
                <div style={{ ...styles.statValue, color: stat.color }}>{stat.value}</div>
                <div style={styles.statLabel}>{stat.label}</div>
                <div style={styles.statSub}>{stat.sub}</div>
              </motion.div>
            ))}
          </div>

          {/* Achievements preview */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            style={styles.achievSection}
          >
            <div style={styles.achievHeader}>
              <span style={styles.achievTitle}>Conquistas</span>
              <button
                style={styles.achievLink}
                onClick={() => navigate('/achievements')}
              >
                Ver todas →
              </button>
            </div>
            <div style={styles.achievRow}>
              {allAchievements.slice(0, 6).map(ach => {
                const isUnlocked = unlockedIds.includes(ach.id)
                const icon = CATEGORY_ICONS[ach.category] ?? '◆'
                return (
                  <div
                    key={ach.id}
                    title={ach.title}
                    style={{
                      ...styles.achievBadge,
                      ...(isUnlocked ? styles.achievBadgeUnlocked : styles.achievBadgeLocked),
                    }}
                  >
                    <span style={{ filter: isUnlocked ? 'none' : 'grayscale(1) opacity(0.3)' }}>
                      {icon}
                    </span>
                  </div>
                )
              })}
            </div>
          </motion.div>

          {/* Sign out */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            style={styles.actions}
          >
            <button style={styles.signOutBtn} onClick={handleSignOut}>
              Sair da conta
            </button>
          </motion.div>
        </div>
      </div>
    </AppShell>
  )
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: '100vh', background: '#0A0A0F', color: '#F8F8FF',
    fontFamily: '"Outfit", system-ui, sans-serif', paddingBottom: 48,
  },
  header: {
    display: 'flex', alignItems: 'center', gap: 16,
    padding: '24px 32px', borderBottom: '1px solid rgba(255,255,255,0.06)',
    background: '#0D0D16',
  },
  backBtn: {
    background: 'none', border: 'none', color: '#6B7280',
    fontSize: 14, cursor: 'pointer', fontFamily: 'inherit',
  },
  title: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 24, fontWeight: 700, color: '#F8F8FF', margin: 0,
  },
  body: { padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20, width: '100%', maxWidth: 760, margin: '0 auto' },
  profileCard: {
    background: '#12121A', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 16, padding: '20px 24px',
    display: 'flex', alignItems: 'center', gap: 16,
  },
  avatar: {
    width: 52, height: 52, borderRadius: '50%',
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: '"Syne", system-ui, sans-serif', fontSize: 22, fontWeight: 700, color: '#fff',
    flexShrink: 0,
  },
  profileInfo: { flex: 1 },
  email: { fontSize: 15, color: '#F8F8FF', fontWeight: 500, marginBottom: 4, wordBreak: 'break-word' },
  planBadge: {
    display: 'inline-block', fontSize: 11, fontFamily: '"DM Mono", monospace',
    color: '#9CA3AF', background: 'rgba(255,255,255,0.06)',
    borderRadius: 4, padding: '2px 8px',
  },
  upgradeBtn: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF', border: 'none', borderRadius: 8,
    padding: '10px 16px', fontSize: 14, fontWeight: 700,
    fontFamily: '"Outfit", system-ui, sans-serif', cursor: 'pointer',
    whiteSpace: 'nowrap',
    display: 'inline-flex',
    alignItems: 'center',
  } as React.CSSProperties,
  xpCard: {
    background: '#12121A', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 16, padding: '20px 24px', display: 'flex',
    flexDirection: 'column', gap: 10,
  },
  xpHeader: { display: 'flex', alignItems: 'center', gap: 8 },
  xpLevel: {
    fontFamily: '"DM Mono", monospace', fontSize: 12,
    color: '#7C3AED', background: 'rgba(124,58,237,0.12)',
    padding: '2px 8px', borderRadius: 4,
  },
  xpTitle: { fontSize: 14, color: '#D1D5DB', flex: 1 },
  xpToNext: {
    fontFamily: '"DM Mono", monospace', fontSize: 11, color: '#6B7280',
  },
  xpBarTrack: {
    height: 6, background: 'rgba(255,255,255,0.08)',
    borderRadius: 3, overflow: 'hidden',
  },
  xpBarFill: {
    height: '100%', background: 'linear-gradient(90deg, #7C3AED, #A855F7)',
    borderRadius: 3, boxShadow: '0 0 8px rgba(124,58,237,0.6)',
  },
  xpValues: {
    display: 'flex', justifyContent: 'space-between',
    fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#6B7280',
  },
  xpMax: { color: '#4B5563' },
  statsGrid: {
    display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10,
  },
  statCard: {
    background: '#12121A', border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: 12, padding: '16px 12px', textAlign: 'center',
    display: 'flex', flexDirection: 'column', gap: 2,
  },
  statValue: {
    fontFamily: '"DM Mono", monospace', fontSize: 22, fontWeight: 500,
    lineHeight: 1,
  },
  statLabel: {
    fontSize: 12, color: '#9CA3AF', marginTop: 4,
  },
  statSub: { fontSize: 11, color: '#6B7280' },
  achievSection: {
    background: '#12121A', border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: 16, padding: '18px 20px', display: 'flex',
    flexDirection: 'column', gap: 14,
  },
  achievHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  achievTitle: {
    fontFamily: '"Syne", system-ui, sans-serif', fontSize: 15, fontWeight: 700, color: '#F8F8FF',
  },
  achievLink: {
    background: 'none', border: 'none', color: '#7C3AED',
    fontSize: 12, cursor: 'pointer', fontFamily: 'inherit',
  },
  achievRow: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  achievBadge: {
    width: 44, height: 44, borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 22, transition: 'all 0.2s',
  },
  achievBadgeUnlocked: {
    background: 'rgba(124,58,237,0.15)', border: '2px solid rgba(124,58,237,0.3)',
    boxShadow: '0 0 10px rgba(124,58,237,0.2)',
  },
  achievBadgeLocked: {
    background: 'rgba(255,255,255,0.04)', border: '2px solid rgba(255,255,255,0.07)',
  },
  actions: { paddingTop: 8 },
  signOutBtn: {
    background: 'none', border: '1px solid rgba(239,68,68,0.2)',
    borderRadius: 8, color: '#EF4444', fontSize: 13,
    padding: '10px 20px', cursor: 'pointer', fontFamily: 'inherit',
    transition: 'all 0.15s',
  },
}
