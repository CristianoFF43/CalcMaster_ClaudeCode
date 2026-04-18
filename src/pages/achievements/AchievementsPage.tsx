// ============================================================
// CalcMaster — AchievementsPage
// Galeria de conquistas com status locked/unlocked
// ============================================================

import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useAchievements } from '@/hooks/useAchievements'
import { useIsMobile } from '@/hooks/useIsMobile'
import AppShell from '@/components/layout/AppShell'

const CATEGORY_ICONS: Record<string, string> = {
  streak: '🔥', xp: '⚡', speed: '⚡', accuracy: '🎯',
  completion: '✓', special: '★', technique: '◈',
}

export default function AchievementsPage() {
  const { user } = useAuth()
  const { unlocked: unlockedArr, all, isLoading } = useAchievements(user?.id)
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)

  const unlockedIds = unlockedArr.map(a => a.id)
  const unlocked = all.filter(a => unlockedIds.includes(a.id))
  const locked   = all.filter(a => !unlockedIds.includes(a.id))

  const hPad = isNarrow ? '12px' : isMobile ? '16px' : '32px'

  return (
    <AppShell>
      <div style={styles.root}>
        {/* Header */}
        <div style={{ ...styles.header, padding: `20px ${hPad}` }}>
          <button onClick={() => navigate('/dashboard')} style={styles.backBtn}>← Início</button>
          <div style={styles.headerInfo}>
            <h1 style={{ ...styles.title, fontSize: isMobile ? 20 : 24 }}>Conquistas</h1>
            <span style={styles.subtitle}>
              {unlocked.length} / {all.length} desbloqueadas
            </span>
          </div>
        </div>

        {/* Progress ring summary */}
        <div style={{ ...styles.summary, padding: `20px ${hPad}` }}>
          <div style={styles.summaryRing}>
            <svg width={isMobile ? 64 : 80} height={isMobile ? 64 : 80} viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
              <circle
                cx="40" cy="40" r="34"
                fill="none"
                stroke="#7C3AED"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 34}`}
                strokeDashoffset={`${2 * Math.PI * 34 * (1 - unlocked.length / all.length)}`}
                transform="rotate(-90 40 40)"
                style={{ transition: 'stroke-dashoffset 1s ease' }}
              />
              <text x="40" y="45" textAnchor="middle" fill="#F8F8FF"
                style={{ fontSize: 18, fontFamily: '"DM Mono", monospace', fontWeight: 500 }}>
                {unlocked.length}
              </text>
            </svg>
          </div>
          <div style={styles.summaryText}>
            <div style={{ ...styles.summaryBig, fontSize: isMobile ? 26 : 32 }}>
              {Math.round((unlocked.length / all.length) * 100)}%
            </div>
            <div style={styles.summaryLabel}>completo</div>
          </div>
        </div>

        {isLoading ? (
          <div style={styles.loading}>Carregando…</div>
        ) : (
          <div style={{ ...styles.sections, padding: `24px ${hPad}` }}>
            {/* Unlocked */}
            {unlocked.length > 0 && (
              <div style={styles.section}>
                <div style={styles.sectionTitle}>Desbloqueadas</div>
                <div style={{
                  ...styles.grid,
                  gridTemplateColumns: isNarrow
                    ? 'repeat(2, 1fr)'
                    : 'repeat(auto-fill, minmax(160px, 1fr))',
                  gap: isMobile ? 8 : 12,
                }}>
                  {unlocked.map((ach, i) => (
                    <motion.div
                      key={ach.id}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.06, type: 'spring', stiffness: 300 }}
                      style={{
                        ...styles.achCard,
                        padding: isMobile ? '14px 10px' : '20px 16px',
                        gap: isMobile ? 6 : 8,
                      }}
                    >
                      <div style={{
                        ...styles.achIconWrap,
                        width: isMobile ? 44 : 56,
                        height: isMobile ? 44 : 56,
                      }}>
                        <span style={{ ...styles.achIcon, fontSize: isMobile ? 22 : 28 }}>
                          {CATEGORY_ICONS[ach.category] ?? '◆'}
                        </span>
                        <div style={styles.achGlow} />
                      </div>
                      <div style={{ ...styles.achTitle, fontSize: isMobile ? 12 : 14 }}>{ach.title}</div>
                      <div style={styles.achDesc}>{ach.description}</div>
                      {ach.xp_reward > 0 && (
                        <div style={styles.achXP}>+{ach.xp_reward} XP</div>
                      )}
                      <div style={styles.achUnlockedBadge}>✓ Conquistado</div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Locked */}
            {locked.length > 0 && (
              <div style={styles.section}>
                <div style={styles.sectionTitle}>Em progresso</div>
                <div style={{
                  ...styles.grid,
                  gridTemplateColumns: isNarrow
                    ? 'repeat(2, 1fr)'
                    : 'repeat(auto-fill, minmax(160px, 1fr))',
                  gap: isMobile ? 8 : 12,
                }}>
                  {locked.map((ach, i) => (
                    <motion.div
                      key={ach.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: (unlocked.length + i) * 0.04 }}
                      style={{
                        ...styles.achCard,
                        ...styles.achCardLocked,
                        padding: isMobile ? '14px 10px' : '20px 16px',
                        gap: isMobile ? 6 : 8,
                      }}
                    >
                      <div style={{
                        ...styles.achIconWrap,
                        ...styles.achIconLocked,
                        width: isMobile ? 44 : 56,
                        height: isMobile ? 44 : 56,
                      }}>
                        <span style={{ ...styles.achIcon, fontSize: isMobile ? 22 : 28, filter: 'grayscale(1) opacity(0.4)' }}>
                          {CATEGORY_ICONS[ach.category] ?? '◆'}
                        </span>
                      </div>
                      <div style={{ ...styles.achTitle, fontSize: isMobile ? 12 : 14, color: '#4B5563' }}>{ach.title}</div>
                      <div style={styles.achDesc}>{ach.description}</div>
                      {ach.xp_reward > 0 && (
                        <div style={{ ...styles.achXP, opacity: 0.4 }}>+{ach.xp_reward} XP</div>
                      )}
                      <div style={styles.achLockedBadge}>🔒 Bloqueado</div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  )
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: '100vh', background: '#0A0A0F', color: '#F8F8FF',
    fontFamily: '"Outfit", system-ui, sans-serif', padding: '0 0 48px',
  },
  header: {
    display: 'flex', alignItems: 'center', gap: 16,
    padding: '24px 32px', borderBottom: '1px solid rgba(255,255,255,0.06)',
    background: '#0D0D16',
  },
  backBtn: {
    background: 'none', border: 'none', color: '#6B7280',
    fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0,
  },
  headerInfo: { flex: 1 },
  title: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 24, fontWeight: 700, color: '#F8F8FF', margin: 0,
  },
  subtitle: {
    fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#6B7280',
  },
  summary: {
    display: 'flex', alignItems: 'center', gap: 20,
    padding: '24px 32px', borderBottom: '1px solid rgba(255,255,255,0.06)',
  },
  summaryRing: { flexShrink: 0 },
  summaryText: { display: 'flex', flexDirection: 'column', gap: 2 },
  summaryBig: {
    fontFamily: '"DM Mono", monospace', fontSize: 32, fontWeight: 500, color: '#F8F8FF',
  },
  summaryLabel: { fontSize: 13, color: '#6B7280' },
  loading: { padding: 32, color: '#6B7280', textAlign: 'center' },
  sections: { padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 32 },
  section: { display: 'flex', flexDirection: 'column', gap: 16 },
  sectionTitle: {
    fontFamily: '"DM Mono", monospace', fontSize: 11, color: '#6B7280',
    letterSpacing: '0.12em', textTransform: 'uppercase',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: 12,
  },
  achCard: {
    background: '#12121A', border: '1px solid rgba(124,58,237,0.15)',
    borderRadius: 16, padding: '20px 16px',
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    gap: 8, textAlign: 'center',
    boxShadow: '0 0 20px rgba(124,58,237,0.05)',
  },
  achCardLocked: {
    border: '1px solid rgba(255,255,255,0.06)',
    background: 'rgba(255,255,255,0.02)',
    boxShadow: 'none',
  },
  achIconWrap: {
    width: 56, height: 56, borderRadius: '50%',
    background: 'rgba(124,58,237,0.15)',
    border: '2px solid rgba(124,58,237,0.3)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    position: 'relative',
    boxShadow: '0 0 12px rgba(124,58,237,0.3)',
  },
  achIconLocked: {
    background: 'rgba(255,255,255,0.04)',
    border: '2px solid rgba(255,255,255,0.08)',
    boxShadow: 'none',
  },
  achIcon: { fontSize: 28, lineHeight: 1 },
  achGlow: {
    position: 'absolute', inset: 0, borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(124,58,237,0.2), transparent 70%)',
    pointerEvents: 'none',
  },
  achTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 14, fontWeight: 700, color: '#F8F8FF',
  },
  achDesc: { fontSize: 11, color: '#6B7280', lineHeight: 1.4 },
  achXP: {
    fontFamily: '"DM Mono", monospace', fontSize: 11,
    color: '#7C3AED', background: 'rgba(124,58,237,0.1)',
    borderRadius: 4, padding: '2px 8px',
  },
  achUnlockedBadge: {
    fontSize: 11, color: '#10B981', fontFamily: '"DM Mono", monospace',
    letterSpacing: '0.05em',
  },
  achLockedBadge: {
    fontSize: 11, color: '#4B5563', fontFamily: '"DM Mono", monospace',
  },
}
