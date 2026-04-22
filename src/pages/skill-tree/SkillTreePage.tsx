// ============================================================
// CalcMaster — Skill Tree (trilha por fase)
// Layout limpo: 4 seções empilhadas, nós em linha horizontal
// sem conexões diagonais entre fases
// ============================================================

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import AppShell from '@/components/layout/AppShell'
import { useAuth } from '@/hooks/useAuth'
import { useProgress } from '@/hooks/useProgress'
import { useIsMobile } from '@/hooks/useIsMobile'
import { CURRICULUM, PHASE_LABELS, SYSTEM_LABELS, type ModuleDefinition } from '@/constants/curriculum'
import { getRequiredPlanForTechnique, hasPlanAccess } from '@/lib/plan-access'

type NodeStatus = 'locked' | 'available' | 'in_progress' | 'completed' | 'mastered'

const PHASE_CONFIG: Record<number, {
  color: string; light: string; border: string; glow: string
  quizLabel: string; quizArrow: string
}> = {
  1: {
    color: '#7C3AED', light: 'rgba(124,58,237,0.12)', border: 'rgba(124,58,237,0.25)',
    glow: 'rgba(124,58,237,0.35)', quizLabel: 'Simulado F1', quizArrow: '#c4b5fd',
  },
  2: {
    color: '#0E7490', light: 'rgba(14,116,144,0.12)', border: 'rgba(14,116,144,0.25)',
    glow: 'rgba(14,116,144,0.35)', quizLabel: 'Simulado F2', quizArrow: '#67e8f9',
  },
  3: {
    color: '#065F46', light: 'rgba(6,95,70,0.12)', border: 'rgba(52,211,153,0.25)',
    glow: 'rgba(6,95,70,0.35)', quizLabel: 'Simulado F3', quizArrow: '#6ee7b7',
  },
  4: {
    color: '#92400E', light: 'rgba(146,64,14,0.12)', border: 'rgba(251,191,36,0.25)',
    glow: 'rgba(146,64,14,0.35)', quizLabel: 'Simulado F4', quizArrow: '#fcd34d',
  },
}

const STATUS_RING: Record<NodeStatus, { bg: string; border: string; shadow: string }> = {
  locked:      { bg: '#1A1A26', border: 'rgba(255,255,255,0.1)', shadow: 'none' },
  available:   { bg: 'rgba(124,58,237,0.18)', border: '#7C3AED', shadow: '0 0 14px rgba(124,58,237,0.45)' },
  in_progress: { bg: 'rgba(124,58,237,0.28)', border: '#9F7AEA', shadow: '0 0 18px rgba(124,58,237,0.55)' },
  completed:   { bg: 'rgba(16,185,129,0.18)', border: '#10B981', shadow: '0 0 12px rgba(16,185,129,0.35)' },
  mastered:    { bg: 'rgba(245,158,11,0.22)', border: '#F59E0B', shadow: '0 0 18px rgba(245,158,11,0.5)' },
}

const STATUS_ICON: Record<NodeStatus, string> = {
  locked:      '🔒',
  available:   '◈',
  in_progress: '▶',
  completed:   '✓',
  mastered:    '★',
}

const MODULE_NUMBERS: Record<string, number> = {}
CURRICULUM.forEach((m, i) => { MODULE_NUMBERS[m.technique] = i + 1 })

// Agrupa por fase (preserva ordem do currículo)
const BY_PHASE: Record<number, ModuleDefinition[]> = { 1: [], 2: [], 3: [], 4: [] }
CURRICULUM.forEach(m => BY_PHASE[m.phase]?.push(m))

// ── NodeDetailPanel ──────────────────────────────────────────
interface NodeDetailPanelProps {
  module: ModuleDefinition
  status: NodeStatus
  isPremium: boolean
  isMobile: boolean
  isNarrow: boolean
  onClose: () => void
  onStart: () => void
  onUpgrade: () => void
}

function NodeDetailPanel({ module, status, isPremium, isMobile, isNarrow, onClose, onStart, onUpgrade }: NodeDetailPanelProps) {
  const mobileBottomOffset = isNarrow ? 96 : 90
  return (
    <motion.div
      style={{
        ...styles.detailPanel,
        ...(isMobile
          ? {
            right: 0, left: 0,
            bottom: `calc(${mobileBottomOffset}px + env(safe-area-inset-bottom))`,
            top: 'auto', transform: 'none', width: '100%',
            borderRadius: 18, borderLeft: 'none', borderRight: 'none',
            borderBottom: '1px solid rgba(124,58,237,0.3)',
            maxHeight: `calc(100vh - ${mobileBottomOffset + 22}px - env(safe-area-inset-bottom))`,
            overflowY: 'auto', padding: '20px 16px 26px',
          }
          : {
            top: 80, bottom: 20, transform: 'none',
            maxHeight: 'calc(100vh - 100px)', overflowY: 'auto',
            padding: '24px 22px',
          }),
      }}
      initial={isMobile ? { y: 28, opacity: 0 } : { x: 40, opacity: 0 }}
      animate={isMobile ? { y: 0, opacity: 1 } : { x: 0, opacity: 1 }}
      exit={isMobile ? { y: 24, opacity: 0 } : { x: 40, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <button onClick={onClose} style={styles.closeBtn}>✕</button>

      <div style={styles.detailPhase}>
        Fase {module.phase} — {PHASE_LABELS[module.phase]}
      </div>
      <h2 style={styles.detailTitle}>{module.title}</h2>
      <p style={styles.detailDesc}>{module.description}</p>

      <div style={styles.detailMeta}>
        <span style={styles.detailMetaItem}>
          <span style={{ color: '#6B7280' }}>Sistema: </span>
          {SYSTEM_LABELS[module.system]}
        </span>
        <span style={styles.detailMetaItem}>
          <span style={{ color: '#6B7280' }}>Estágios: </span>
          {module.stageCount}
        </span>
        <span style={styles.detailMetaItem}>
          <span style={{ color: '#6B7280' }}>XP: </span>
          <span style={{ color: '#7C3AED', fontFamily: '"DM Mono", monospace' }}>
            +{module.xpReward}
          </span>
        </span>
      </div>

      {isPremium && status === 'locked' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={styles.premiumMsg}>
            👑 Módulo Premium — disponível no plano pago
          </div>
          <button onClick={onUpgrade} style={styles.upgradeBtn}>
            Ver planos →
          </button>
        </div>
      ) : status === 'locked' ? (
        <div style={styles.lockedMsg}>
          🔒 Complete os módulos anteriores para desbloquear
        </div>
      ) : (
        <button onClick={onStart} style={styles.startBtn}>
          {status === 'completed' || status === 'mastered' ? 'Revisar' : 'Iniciar'} →
        </button>
      )}
    </motion.div>
  )
}

// ── PhaseSection ─────────────────────────────────────────────
interface PhaseSectionProps {
  phase: 1 | 2 | 3 | 4
  modules: ModuleDefinition[]
  selected: ModuleDefinition | null
  getStatus: (t: string) => NodeStatus
  userPlan: string
  isAdmin: boolean
  isMobile: boolean
  isNarrow: boolean
  quizUnlocked: boolean
  quizProgress: string
  onSelect: (m: ModuleDefinition) => void
  onQuiz: () => void
}

function PhaseSection({
  phase, modules, selected, getStatus, userPlan, isAdmin,
  isMobile, isNarrow, quizUnlocked, quizProgress, onSelect, onQuiz,
}: PhaseSectionProps) {
  const cfg = PHASE_CONFIG[phase]
  const nodeSize = isMobile ? (isNarrow ? 40 : 44) : 52

  return (
    <div style={{
      background: cfg.light,
      border: `1px solid ${cfg.border}`,
      borderRadius: 18,
      padding: isMobile ? '16px 14px 18px' : '20px 24px 22px',
      display: 'flex',
      flexDirection: 'column',
      gap: 16,
    }}>
      {/* Phase header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          background: cfg.color,
          borderRadius: 8,
          padding: '3px 10px',
          fontFamily: '"DM Mono", monospace',
          fontSize: 11,
          fontWeight: 700,
          color: '#fff',
          letterSpacing: '0.08em',
        }}>
          F{phase}
        </div>
        <span style={{
          fontFamily: '"Syne", system-ui, sans-serif',
          fontSize: isMobile ? 14 : 15,
          fontWeight: 700,
          color: '#E5E7EB',
          letterSpacing: '-0.2px',
        }}>
          {PHASE_LABELS[phase]}
        </span>
        <span style={{
          marginLeft: 'auto',
          fontFamily: '"DM Mono", monospace',
          fontSize: 12,
          color: 'rgba(255,255,255,0.35)',
        }}>
          {modules.filter(m => {
            const s = getStatus(m.technique)
            return s === 'completed' || s === 'mastered'
          }).length}/{modules.length}
        </span>
      </div>

      {/* Track */}
      <div style={{ position: 'relative', padding: `${nodeSize / 2}px 0 ${nodeSize * 0.85}px` }}>
        {/* Background connector line */}
        <div style={{
          position: 'absolute',
          top: nodeSize / 2,
          left: nodeSize / 2,
          right: nodeSize / 2,
          height: 2,
          background: `linear-gradient(90deg, ${cfg.color}55, ${cfg.color}22)`,
          borderRadius: 2,
        }} />

        {/* Nodes row */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          position: 'relative',
        }}>
          {modules.map((module, idx) => {
            const status = getStatus(module.technique) as NodeStatus
            const ring = STATUS_RING[status]
            const isSelected = selected?.technique === module.technique
            const required = getRequiredPlanForTechnique(module.technique)
            const needsPremium = !isAdmin && !hasPlanAccess(userPlan as any, required) && required !== 'started'
            const modNum = MODULE_NUMBERS[module.technique]

            // Short label (first word, max 6 chars)
            const words = module.title.split(' ')
            const shortLabel = words[words.length - 1].slice(0, 7)

            return (
              <motion.button
                key={module.technique}
                onClick={() => onSelect(module)}
                title={module.title}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 0,
                  flex: 1,
                  position: 'relative',
                }}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04, type: 'spring', stiffness: 320 }}
              >
                {/* Node circle */}
                <div
                  className={status === 'available' ? 'pulse-available' : ''}
                  style={{
                    width: nodeSize,
                    height: nodeSize,
                    borderRadius: '50%',
                    background: ring.bg,
                    border: `2px solid ${isSelected ? cfg.color : ring.border}`,
                    boxShadow: isSelected
                      ? `${ring.shadow}, 0 0 0 3px ${cfg.color}55`
                      : ring.shadow,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    transition: 'box-shadow 0.2s, border-color 0.2s',
                    flexShrink: 0,
                  }}
                >
                  <span style={{ fontSize: isMobile ? 14 : 16, lineHeight: 1 }}>
                    {STATUS_ICON[status]}
                  </span>

                  {/* Module number badge */}
                  <div style={{
                    position: 'absolute',
                    top: -8,
                    right: -4,
                    background: '#0D0D16',
                    border: `1px solid ${cfg.border}`,
                    borderRadius: 6,
                    padding: '0 4px',
                    fontFamily: '"DM Mono", monospace',
                    fontSize: 9,
                    fontWeight: 700,
                    color: status === 'locked' ? 'rgba(255,255,255,0.3)' : cfg.color,
                    lineHeight: '16px',
                  }}>
                    {modNum}
                  </div>

                  {/* Premium crown */}
                  {needsPremium && status === 'locked' && (
                    <div style={{
                      position: 'absolute',
                      bottom: -6,
                      right: -4,
                      fontSize: 10,
                      lineHeight: 1,
                    }}>👑</div>
                  )}
                </div>

                {/* Label */}
                <span style={{
                  fontFamily: '"DM Mono", monospace',
                  fontSize: isMobile ? 9 : 10,
                  fontWeight: 600,
                  color: status === 'locked' ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.65)',
                  textAlign: 'center',
                  maxWidth: nodeSize + 8,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  letterSpacing: '0.03em',
                }}>
                  {shortLabel}
                </span>
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Quiz button */}
      {quizUnlocked ? (
        <button
          onClick={onQuiz}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            padding: isMobile ? '9px 16px' : '10px 20px',
            background: `linear-gradient(135deg, ${cfg.color}cc, ${cfg.color})`,
            border: `1px solid ${cfg.border}`,
            borderRadius: 10, color: '#fff',
            fontSize: isMobile ? 13 : 14, fontWeight: 700, cursor: 'pointer',
            boxShadow: `0 0 16px ${cfg.glow}`,
            fontFamily: '"Syne", system-ui, sans-serif',
            width: '100%',
          }}
        >
          <span>⚡</span>
          <span>{cfg.quizLabel} — Testar conhecimentos</span>
        </button>
      ) : (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          padding: isMobile ? '8px 14px' : '9px 18px',
          background: 'rgba(39,39,42,0.5)',
          border: '1px solid #3f3f46',
          borderRadius: 10, color: '#52525b', fontSize: 12,
          fontFamily: '"DM Mono", monospace',
        }}>
          <span>🔒</span>
          <span>{cfg.quizLabel} — {quizProgress}</span>
        </div>
      )}
    </div>
  )
}

// ── Página principal ─────────────────────────────────────────
export default function SkillTreePage() {
  const { user, plan, isAdmin } = useAuth()
  const { getModuleStatus } = useProgress(user?.id, plan, isAdmin)
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)
  const [selected, setSelected] = useState<ModuleDefinition | null>(null)

  // Quiz unlock checks
  const F1_FREE = ['vocabulary', 'x11', 'x12', 'nikhilam_complement', 'ekadhikena']
  const F2_TECH = ['x6', 'x7', 'x5', 'nikhilam_mult', 'ekanyunena']
  const F3_TECH = ['x9', 'x8', 'x4', 'x3', 'nikhilam_above', 'urdhva_2x2', 'yaavadunam']
  const F4_TECH = ['two_hand', 'fast_add', 'urdhva_3x3', 'nikhilam_mixed', 'division', 'applications']

  const countDone = (techs: string[]) =>
    techs.filter(t => { const s = getModuleStatus(t); return s === 'completed' || s === 'mastered' }).length

  const f1Done = countDone(F1_FREE)
  const f2Done = countDone(F2_TECH)
  const f3Done = countDone(F3_TECH)
  const f4Done = countDone(F4_TECH)

  const quizConfig = [
    { phase: 1 as const, unlocked: f1Done >= 4, progress: `${f1Done}/5 módulos para desbloquear` },
    { phase: 2 as const, unlocked: f2Done >= 4, progress: `${f2Done}/5 módulos para desbloquear` },
    { phase: 3 as const, unlocked: f3Done >= 5, progress: `${f3Done}/7 módulos para desbloquear` },
    { phase: 4 as const, unlocked: f4Done >= 4, progress: `${f4Done}/6 módulos para desbloquear` },
  ]

  const selectedStatus = selected ? getModuleStatus(selected.technique) as NodeStatus : 'locked'
  const selectedRequired = selected ? getRequiredPlanForTechnique(selected.technique) : 'started'
  const selectedIsPremium = !isAdmin && !hasPlanAccess(plan, selectedRequired) && selectedRequired !== 'started'

  return (
    <AppShell>
      <div style={{
        padding: isMobile ? (isNarrow ? '14px 12px' : '16px 14px') : '28px 28px',
        display: 'flex',
        flexDirection: 'column',
        gap: isMobile ? 12 : 16,
        maxWidth: 860,
        margin: '0 auto',
        width: '100%',
        boxSizing: 'border-box',
      }}>
        {/* Header */}
        <div>
          <h1 style={{
            fontFamily: '"Syne", system-ui, sans-serif',
            fontSize: isMobile ? 22 : 26,
            fontWeight: 800, color: '#F8F8FF', margin: 0, letterSpacing: '-0.5px',
          }}>
            Mapa de Técnicas
          </h1>
          <p style={{ fontSize: isMobile ? 13 : 14, color: '#9CA3AF', margin: '4px 0 0' }}>
            Sua jornada do básico ao domínio absoluto
          </p>
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          {([
            ['locked', '#1A1A26', 'rgba(255,255,255,0.1)', 'Bloqueado'],
            ['available', 'rgba(124,58,237,0.18)', '#7C3AED', 'Disponível'],
            ['in_progress', 'rgba(124,58,237,0.28)', '#9F7AEA', 'Em progresso'],
            ['completed', 'rgba(16,185,129,0.18)', '#10B981', 'Concluído'],
            ['mastered', 'rgba(245,158,11,0.22)', '#F59E0B', 'Dominado'],
          ] as const).map(([, bg, border, label]) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: bg, border: `1.5px solid ${border}` }} />
              <span style={{ fontSize: 11, color: '#9CA3AF', fontFamily: '"DM Mono", monospace' }}>{label}</span>
            </div>
          ))}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ fontSize: 10 }}>👑</span>
            <span style={{ fontSize: 11, color: '#9CA3AF', fontFamily: '"DM Mono", monospace' }}>Premium</span>
          </div>
        </div>

        {/* Phase sections */}
        {quizConfig.map(({ phase, unlocked, progress }) => (
          <PhaseSection
            key={phase}
            phase={phase}
            modules={BY_PHASE[phase]}
            selected={selected}
            getStatus={t => getModuleStatus(t) as NodeStatus}
            userPlan={plan}
            isAdmin={isAdmin}
            isMobile={isMobile}
            isNarrow={isNarrow}
            quizUnlocked={unlocked}
            quizProgress={progress}
            onSelect={m => setSelected(selected?.technique === m.technique ? null : m)}
            onQuiz={() => navigate(`/phase-quiz/${phase}`)}
          />
        ))}

        {/* Bottom padding for mobile nav */}
        {isMobile && <div style={{ height: 16 }} />}
      </div>

      {/* Detail panel */}
      <AnimatePresence>
        {selected && (
          <NodeDetailPanel
            module={selected}
            status={selectedStatus}
            isPremium={selectedIsPremium}
            isMobile={isMobile}
            isNarrow={isNarrow}
            onClose={() => setSelected(null)}
            onStart={() => navigate(`/lesson/${selected.technique}/0`)}
            onUpgrade={() => navigate('/upgrade')}
          />
        )}
      </AnimatePresence>
    </AppShell>
  )
}

const styles: Record<string, React.CSSProperties> = {
  detailPanel: {
    position: 'fixed',
    right: 24,
    top: '50%',
    transform: 'translateY(-50%)',
    width: 300,
    background: '#12121A',
    border: '1px solid rgba(124,58,237,0.3)',
    borderRadius: 20,
    padding: '24px 22px',
    zIndex: 220,
    boxShadow: '0 0 40px rgba(0,0,0,0.7)',
  },
  closeBtn: {
    position: 'absolute',
    top: 14, right: 14,
    background: 'none', border: 'none',
    color: '#6B7280', cursor: 'pointer',
    fontSize: 16, padding: 4,
  },
  detailPhase: {
    fontSize: 11, color: '#A78BFA', fontWeight: 600,
    letterSpacing: '0.06em', textTransform: 'uppercase',
    marginBottom: 8, fontFamily: '"DM Mono", monospace',
  },
  detailTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 19, fontWeight: 700, color: '#F8F8FF',
    margin: '0 0 10px', letterSpacing: '-0.3px',
  },
  detailDesc: {
    fontSize: 14, color: '#D1D5DB', lineHeight: 1.6, margin: '0 0 16px',
  },
  detailMeta: {
    display: 'flex', flexDirection: 'column', gap: 6,
    marginBottom: 20, padding: '12px 14px',
    background: 'rgba(255,255,255,0.03)',
    borderRadius: 10, border: '1px solid rgba(255,255,255,0.06)',
  },
  detailMetaItem: { fontSize: 13, color: '#F8F8FF' },
  lockedMsg: {
    padding: '10px 14px', background: 'rgba(255,255,255,0.04)',
    borderRadius: 10, fontSize: 14, color: '#9CA3AF', textAlign: 'center',
  },
  premiumMsg: {
    padding: '10px 14px', background: 'rgba(245,158,11,0.08)',
    border: '1px solid rgba(245,158,11,0.25)',
    borderRadius: 10, fontSize: 13, color: '#FCD34D', textAlign: 'center',
  },
  startBtn: {
    width: '100%',
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF', border: 'none', borderRadius: 10,
    padding: '12px 20px', fontSize: 15, fontWeight: 600,
    cursor: 'pointer', fontFamily: '"Syne", system-ui, sans-serif',
    letterSpacing: '0.02em', boxShadow: '0 0 20px rgba(124,58,237,0.35)',
  },
  upgradeBtn: {
    width: '100%',
    background: 'linear-gradient(135deg, #92400E, #B45309)',
    color: '#FEF3C7', border: 'none', borderRadius: 10,
    padding: '11px 20px', fontSize: 14, fontWeight: 600,
    cursor: 'pointer', fontFamily: '"Syne", system-ui, sans-serif',
    letterSpacing: '0.02em',
  },
}
