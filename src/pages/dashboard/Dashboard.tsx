// ============================================================
// CalcMaster — Dashboard principal
// Estado imediato do aluno: streak, XP, módulo atual, revisões
// ============================================================

import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import AppShell from '@/components/layout/AppShell'
import { useAuth } from '@/hooks/useAuth'
import { useStreak } from '@/hooks/useStreak'
import { useXP } from '@/hooks/useXP'
import { useSpacedRepetition } from '@/hooks/useSpacedRepetition'
import { useDailyProgress } from '@/hooks/useDailyProgress'
import { useCurrentModule } from '@/hooks/useCurrentModule'
import CreatePasswordBanner from '@/components/dashboard/CreatePasswordBanner'
import MethodsIntroCard from '@/components/dashboard/MethodsIntroCard'
import { useIsMobile } from '@/hooks/useIsMobile'
import { getNextLessonIndex } from '@/lib/lesson-progress'

const SYSTEM_LABELS: Record<string, string> = {
  trachtenberg: 'Trachtenberg',
  vedic:        'Matemática Védica',
  mixed:        'Misto',
  foundations:  'Fundamentos',
}

const CIRCUMFERENCE = 2 * Math.PI * 28

const FADE_UP = {
  hidden: { opacity: 0, y: 16 },
  show:   { opacity: 1, y: 0 },
}

const STAGGER = {
  hidden: {},
  show:   { transition: { staggerChildren: 0.07 } },
}

export default function Dashboard() {
  const { user, isAdmin, plan } = useAuth()
  const streak        = useStreak(user?.id)
  const xp            = useXP(user?.id)
  const dailyProgress = useDailyProgress(user?.id, 3)
  const currentModule = useCurrentModule(user?.id)
  const { dueReviews, hasDueReviews } = useSpacedRepetition(user?.id)
  const navigate  = useNavigate()
  const isMobile  = useIsMobile()
  const isNarrow  = useIsMobile(430)

  const displayName = user?.user_metadata?.display_name
    ?? user?.email?.split('@')[0]
    ?? 'Calculador'

  return (
    <AppShell>
      <div style={{ ...styles.page, padding: isMobile ? (isNarrow ? '14px 14px 24px' : '16px 16px 24px') : '32px 40px' }}>
        {/* ── Banner: criar senha (Magic Link → senha) ── */}
        {user && <CreatePasswordBanner user={user} />}

        {/* ── Header ── */}
        <motion.div
          style={styles.header}
          initial="hidden"
          animate="show"
          variants={STAGGER}
        >
          <motion.div variants={FADE_UP}>
            <p style={styles.greeting}>Bem-vindo de volta,</p>
            <h1 style={{ ...styles.name, fontSize: isMobile ? 24 : 32 }}>{displayName}</h1>
          </motion.div>
          <motion.div
            variants={FADE_UP}
            style={{
              ...styles.headerMeta,
              marginTop: isMobile ? 8 : 0,
              gap: isNarrow ? 8 : 10,
              flexWrap: isMobile ? 'wrap' : 'nowrap',
              justifyContent: isMobile ? 'flex-start' : 'flex-end',
            }}
          >
            <span style={styles.dateChip}>
              {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </span>
            {isMobile && plan === 'started' && !isAdmin && (
              <button
                className="upgrade-pulse"
                onClick={() => navigate('/upgrade')}
                style={styles.mobileUpgradeBtn}
              >
                Upgrade →
              </button>
            )}
            {isAdmin && (
              <button
                onClick={() => navigate('/admin')}
                style={styles.adminBtn}
              >
                ⚙ Admin
              </button>
            )}
          </motion.div>
        </motion.div>

        {/* ── Introdução aos Métodos ── */}
        <MethodsIntroCard />

        {/* ── Banner de revisões vencidas ── */}
        {hasDueReviews && (
          <motion.div
            style={{ ...styles.reviewBanner, padding: isMobile ? '14px 14px' : '14px 20px', gap: isMobile ? 10 : 14, alignItems: isNarrow ? 'flex-start' : 'center' }}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            onClick={() => navigate('/review')}
          >
            <span style={styles.reviewIcon}>↺</span>
            <div>
              <p style={{ ...styles.reviewTitle, fontSize: isMobile ? 15 : 14 }}>
                {dueReviews.length} técnica{dueReviews.length > 1 ? 's' : ''} precisam de revisão
              </p>
              <p style={{ ...styles.reviewSub, fontSize: isMobile ? 14 : 13 }}>
                Não deixe o conhecimento esfriar. Revise agora.
              </p>
            </div>
            <span style={{ ...styles.reviewCta, fontSize: isMobile ? 14 : 13, marginLeft: isNarrow ? 0 : 'auto' }}>Revisar →</span>
          </motion.div>
        )}

        {/* ── Stats grid ── */}
        <motion.div
          style={{ ...styles.statsGrid, gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)' }}
          initial="hidden"
          animate="show"
          variants={STAGGER}
        >
          {/* Streak */}
          <motion.div variants={FADE_UP} style={{ ...styles.statCard, ...styles.statCardStreak }}>
            <div style={styles.statIcon}>
              <span className="fire-icon" style={{ fontSize: 32 }}>🔥</span>
            </div>
            <div style={styles.statNumber}>
              <span style={{ ...styles.bigNumber, color: '#F59E0B' }}>
                {streak.current}
              </span>
              <span style={styles.statUnit}>dias</span>
            </div>
            <p style={styles.statLabel}>Streak atual</p>
            {streak.multiplier > 1 && (
              <div style={styles.multiplierPill}>
                {streak.multiplier}× XP
              </div>
            )}
            <div style={styles.statFooter}>
              Recorde: <strong style={{ color: '#F59E0B' }}>{streak.max}</strong>
            </div>
          </motion.div>

          {/* XP / Nível */}
          <motion.div variants={FADE_UP} style={{ ...styles.statCard, ...styles.statCardXP }}>
            <div style={styles.xpLevelDisplay}>
              <span style={styles.xpLevelNumber}>{xp.level}</span>
              <span style={styles.xpLevelLabel}>NÍVEL</span>
            </div>
            <p style={styles.xpTitleDisplay}>{xp.levelTitle}</p>

            <div style={styles.xpBarArea}>
              <div style={styles.xpBarTrack}>
                <motion.div
                  style={styles.xpBarFill}
                  initial={{ width: 0 }}
                  animate={{ width: `${xp.progressPercent}%` }}
                  transition={{ duration: 1.2, ease: [0.4, 0, 0.2, 1], delay: 0.4 }}
                />
                {/* Glowing head */}
                <motion.div
                  style={styles.xpBarGlow}
                  initial={{ left: 0 }}
                  animate={{ left: `${xp.progressPercent}%` }}
                  transition={{ duration: 1.2, ease: [0.4, 0, 0.2, 1], delay: 0.4 }}
                />
              </div>
              <div style={styles.xpBarNumbers}>
                <span style={styles.xpCurrent}>{xp.total.toLocaleString('pt-BR')} XP</span>
                {xp.xpNeededForNext > 0 && (
                  <span style={styles.xpNext}>faltam {xp.xpNeededForNext.toLocaleString('pt-BR')}</span>
                )}
              </div>
            </div>
          </motion.div>

          {/* Meta do dia */}
          <motion.div variants={FADE_UP} style={{ ...styles.statCard, ...styles.statCardGoal }}>
            <div style={styles.goalCircle}>
              <svg viewBox="0 0 64 64" style={{ width: 64, height: 64 }}>
                <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(124,58,237,0.15)" strokeWidth="6" />
                <circle
                  cx="32" cy="32" r="28" fill="none"
                  stroke={dailyProgress.percent >= 100 ? '#10B981' : '#7C3AED'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={CIRCUMFERENCE * (1 - dailyProgress.percent / 100)}
                  transform="rotate(-90 32 32)"
                  style={{ transition: 'stroke-dashoffset 1s ease' }}
                />
              </svg>
              <span style={styles.goalPercent}>{dailyProgress.percent}%</span>
            </div>
            <p style={styles.statLabel}>Meta diária</p>
            <p style={styles.goalSub}>{dailyProgress.completed} de {dailyProgress.goal} lições</p>
          </motion.div>
        </motion.div>

        {/* ── Continuar aprendendo ── */}
        <motion.div
          style={styles.section}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h2 style={styles.sectionTitle}>Continuar</h2>
          <div
            style={styles.continueCard}
            onClick={() => navigate(
              currentModule.module
                ? `/lesson/${currentModule.module.technique}/${getNextLessonIndex(currentModule.sessionsCount, currentModule.module.stageCount)}`
                : '/skill-tree'
            )}
          >
            <div style={styles.continueLeft}>
              <div style={styles.continueBadge}>
                {currentModule.module
                  ? (SYSTEM_LABELS[currentModule.module.system] ?? 'Módulo')
                  : '—'}
              </div>
              <h3 style={styles.continueTitle}>
                {currentModule.isLoading
                  ? 'Carregando...'
                  : (currentModule.module?.title ?? 'Nenhum módulo em progresso')}
              </h3>
              <p style={styles.continueSub}>
                {currentModule.module
                  ? `Sessão ${currentModule.sessionsCount + 1} de ${currentModule.module.stageCount} • ${currentModule.module.description.slice(0, 50)}…`
                  : 'Comece pelo Mapa de Técnicas'}
              </p>
              <div style={styles.continueProgress}>
                <div style={styles.continueProgressBar}>
                  <motion.div
                    style={{ ...styles.continueProgressFill, width: `${currentModule.progressPercent}%` }}
                    initial={{ width: 0 }}
                    animate={{ width: `${currentModule.progressPercent}%` }}
                    transition={{ duration: 0.8, delay: 0.5 }}
                  />
                </div>
                <span style={styles.continueProgressText}>{currentModule.progressPercent}%</span>
              </div>
            </div>
            <div style={styles.continueCta}>
              <div style={styles.continueCtaBtn}>▶</div>
            </div>
          </div>
        </motion.div>

        {/* ── Ações rápidas ── */}
        <motion.div
          style={styles.section}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h2 style={styles.sectionTitle}>Ações rápidas</h2>
          <div style={{ ...styles.quickActions, gridTemplateColumns: isNarrow ? 'repeat(2, minmax(0, 1fr))' : 'repeat(3, 1fr)', gap: isMobile ? 8 : 12 }}>
            {[
              { icon: '◈', label: 'Ver mapa', sub: 'Skill Tree completa', to: '/skill-tree', color: '#7C3AED' },
              { icon: '⚡', label: 'Speed Challenge', sub: 'Bata seu recorde', to: '/challenge/x11', color: '#F59E0B' },
              { icon: '↺', label: 'Revisão', sub: dueReviews.length > 0 ? `${dueReviews.length} pendentes` : 'Sem pendências', to: '/review', color: '#10B981' },
            ].map((action) => (
              <motion.div
                key={action.to}
                style={{ ...styles.quickCard, padding: isMobile ? '16px 14px' : '18px 18px' }}
                whileHover={{ y: -3, transition: { duration: 0.15 } }}
                onClick={() => navigate(action.to)}
              >
                <span style={{ ...styles.quickIcon, color: action.color, fontSize: isMobile ? 22 : 24 }}>{action.icon}</span>
                <p style={{ ...styles.quickLabel, fontSize: isMobile ? 14 : 15 }}>{action.label}</p>
                <p style={{ ...styles.quickSub, fontSize: isMobile ? 12.5 : 13 }}>{action.sub}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </AppShell>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    padding: '32px 40px',
    maxWidth: 960,
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 28,
  },
  header: {
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  greeting: {
    color: '#9CA3AF',
    fontSize: 15,
    margin: 0,
    fontWeight: 400,
  },
  name: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 32,
    fontWeight: 800,
    color: '#F8F8FF',
    margin: '4px 0 0',
    letterSpacing: '-0.5px',
  },
  headerMeta: { paddingBottom: 4, display: 'flex', alignItems: 'center', gap: 10 },
  adminBtn: {
    background: 'rgba(124,58,237,0.15)',
    border: '1px solid rgba(124,58,237,0.4)',
    borderRadius: 20,
    padding: '5px 14px',
    fontSize: 12,
    fontWeight: 600,
    color: '#A78BFA',
    cursor: 'pointer',
    fontFamily: 'inherit',
    transition: 'all 0.15s',
  },
  mobileUpgradeBtn: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    border: '1px solid rgba(167,139,250,0.4)',
    borderRadius: 20,
    padding: '6px 14px',
    fontSize: 12,
    fontWeight: 700,
    color: '#F8F8FF',
    cursor: 'pointer',
    fontFamily: '"Outfit", system-ui, sans-serif',
    boxShadow: '0 0 12px rgba(124,58,237,0.3)',
    whiteSpace: 'nowrap',
  },
  dateChip: {
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: '5px 12px',
    fontSize: 13,
    color: '#D1D5DB',
    textTransform: 'capitalize',
  },

  reviewBanner: {
    background: 'rgba(16,185,129,0.08)',
    border: '1px solid rgba(16,185,129,0.25)',
    borderRadius: 14,
    padding: '14px 20px',
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  reviewIcon: {
    fontSize: 24,
    color: '#10B981',
    fontFamily: '"DM Mono", monospace',
  },
  reviewTitle: {
    color: '#10B981',
    fontWeight: 600,
    fontSize: 14,
    margin: 0,
  },
  reviewSub: {
    color: '#9CA3AF',
    fontSize: 13,
    margin: '2px 0 0',
  },
  reviewCta: {
    marginLeft: 'auto',
    color: '#10B981',
    fontSize: 13,
    fontWeight: 600,
    whiteSpace: 'nowrap',
  },

  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 16,
  },
  statCard: {
    background: '#12121A',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 18,
    padding: '20px 22px',
    position: 'relative',
    overflow: 'hidden',
    cursor: 'default',
  },
  statCardStreak: {
    borderColor: 'rgba(245,158,11,0.2)',
    background: 'linear-gradient(135deg, #12121A, rgba(245,158,11,0.05))',
  },
  statCardXP: {
    borderColor: 'rgba(124,58,237,0.2)',
    background: 'linear-gradient(135deg, #12121A, rgba(124,58,237,0.05))',
  },
  statCardGoal: {
    borderColor: 'rgba(16,185,129,0.2)',
    background: 'linear-gradient(135deg, #12121A, rgba(16,185,129,0.05))',
  },
  statIcon: { marginBottom: 8 },
  statNumber: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 4,
    marginBottom: 4,
  },
  bigNumber: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 40,
    fontWeight: 800,
    lineHeight: 1,
    letterSpacing: '-1px',
  },
  statUnit: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 13,
    color: '#9CA3AF',
    margin: 0,
  },
  multiplierPill: {
    display: 'inline-block',
    marginTop: 8,
    background: 'rgba(245,158,11,0.15)',
    color: '#F59E0B',
    fontFamily: '"DM Mono", monospace',
    fontSize: 11,
    fontWeight: 500,
    padding: '3px 8px',
    borderRadius: 6,
    border: '1px solid rgba(245,158,11,0.3)',
  },
  statFooter: {
    marginTop: 8,
    fontSize: 12,
    color: '#9CA3AF',
  },
  xpLevelDisplay: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 6,
    marginBottom: 2,
  },
  xpLevelNumber: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 40,
    fontWeight: 800,
    color: '#7C3AED',
    lineHeight: 1,
    letterSpacing: '-1px',
  },
  xpLevelLabel: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 11,
    fontWeight: 500,
    color: '#6B7280',
    letterSpacing: '1px',
  },
  xpTitleDisplay: {
    fontSize: 14,
    color: '#D1D5DB',
    margin: '0 0 14px',
    fontWeight: 500,
  },
  xpBarArea: { marginTop: 'auto' },
  xpBarTrack: {
    height: 6,
    background: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'visible',
    position: 'relative',
  },
  xpBarFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #5B21B6, #7C3AED, #A855F7)',
    borderRadius: 3,
    position: 'absolute',
    top: 0,
    left: 0,
  },
  xpBarGlow: {
    position: 'absolute',
    top: '50%',
    transform: 'translate(-50%, -50%)',
    width: 12,
    height: 12,
    borderRadius: '50%',
    background: '#A855F7',
    boxShadow: '0 0 8px 3px rgba(168,85,247,0.6)',
    zIndex: 2,
  },
  xpBarNumbers: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  xpCurrent: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 12,
    color: '#A78BFA',
  },
  xpNext: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  goalCircle: {
    position: 'relative',
    width: 64,
    height: 64,
    marginBottom: 10,
  },
  goalPercent: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    fontFamily: '"DM Mono", monospace',
    fontSize: 13,
    fontWeight: 500,
    color: '#7C3AED',
  },
  goalSub: {
    marginTop: 4,
    fontSize: 13,
    color: '#D1D5DB',
  },

  section: { display: 'flex', flexDirection: 'column', gap: 12 },
  sectionTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 17,
    fontWeight: 700,
    color: '#9CA3AF',
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
    margin: 0,
  },
  continueCard: {
    background: '#12121A',
    border: '1px solid rgba(124,58,237,0.25)',
    borderRadius: 18,
    padding: '22px 24px',
    display: 'flex',
    alignItems: 'center',
    gap: 20,
    cursor: 'pointer',
    transition: 'all 0.2s',
    position: 'relative',
    overflow: 'hidden',
  },
  continueLeft: { flex: 1 },
  continueBadge: {
    display: 'inline-block',
    background: 'rgba(124,58,237,0.15)',
    color: '#A855F7',
    border: '1px solid rgba(124,58,237,0.3)',
    borderRadius: 6,
    padding: '2px 10px',
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  continueTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 20,
    fontWeight: 700,
    color: '#F8F8FF',
    margin: '0 0 4px',
    letterSpacing: '-0.3px',
  },
  continueSub: {
    fontSize: 14,
    color: '#9CA3AF',
    margin: '0 0 14px',
  },
  continueProgress: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  continueProgressBar: {
    flex: 1,
    height: 5,
    background: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  continueProgressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #7C3AED, #A855F7)',
    borderRadius: 3,
  },
  continueProgressText: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 13,
    color: '#A78BFA',
  },
  continueCta: { flexShrink: 0 },
  continueCtaBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 18,
    color: '#F8F8FF',
    boxShadow: '0 0 20px rgba(124,58,237,0.4)',
  },
  quickActions: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 12,
  },
  quickCard: {
    background: '#12121A',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 16,
    padding: '18px 18px',
    cursor: 'pointer',
    transition: 'border-color 0.2s',
  },
  quickIcon: {
    fontSize: 24,
    display: 'block',
    marginBottom: 10,
  },
  quickLabel: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 15,
    fontWeight: 600,
    color: '#F8F8FF',
    margin: '0 0 4px',
  },
  quickSub: {
    fontSize: 13,
    color: '#9CA3AF',
    margin: 0,
  },
}
