// ============================================================
// CalcMaster — Skill Tree (mapa de constelação)
// Visual de mapa/RPG — não lista, não grid
// ============================================================

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import AppShell from '@/components/layout/AppShell'
import { useAuth } from '@/hooks/useAuth'
import { useProgress } from '@/hooks/useProgress'
import { useIsMobile } from '@/hooks/useIsMobile'
import { CURRICULUM, PHASE_LABELS, SYSTEM_LABELS, type ModuleDefinition } from '@/constants/curriculum'

type NodeStatus = 'locked' | 'available' | 'in_progress' | 'completed' | 'mastered'

// ── Layout em grade estruturada por fase ────────────────────────────────
// Fase 1 (6 nós): y=11%   | Fase 2 (6 nós): y=37%
// Fase 3 (7 nós): y=63%   | Fase 4 (6 nós): y=86%
// Cada fase distribui os nós igualmente de x=8% a x=88%

const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  // Fase 1 — 6 nós, espaçamento 16%
  'vocabulary':          { x:  8, y: 11 },
  'x11':                 { x: 24, y: 11 },
  'x12':                 { x: 40, y: 11 },
  'nikhilam_complement': { x: 56, y: 11 },
  'ekadhikena':          { x: 72, y: 11 },
  'beejank':             { x: 88, y: 11 },

  // Fase 2 — 6 nós, espaçamento 16%
  'x6':             { x:  8, y: 37 },
  'x7':             { x: 24, y: 37 },
  'x5':             { x: 40, y: 37 },
  'nikhilam_mult':  { x: 56, y: 37 },
  'ekanyunena':     { x: 72, y: 37 },
  'technique_pick': { x: 88, y: 37 },

  // Fase 3 — 7 nós, espaçamento ~13.3%
  'x9':             { x:  8, y: 63 },
  'x8':             { x: 21, y: 63 },
  'x4':             { x: 35, y: 63 },
  'x3':             { x: 48, y: 63 },
  'nikhilam_above': { x: 61, y: 63 },
  'urdhva_2x2':     { x: 75, y: 63 },
  'yaavadunam':     { x: 88, y: 63 },

  // Fase 4 — 6 nós, espaçamento 16%
  'two_hand':       { x:  8, y: 86 },
  'fast_add':       { x: 24, y: 86 },
  'urdhva_3x3':     { x: 40, y: 86 },
  'nikhilam_mixed': { x: 56, y: 86 },
  'division':       { x: 72, y: 86 },
  'applications':   { x: 88, y: 86 },
}

// ── Conexões — malha estruturada (horizontal + vertical + diagonais) ───
// Forma um poliedro planar com todas as fases interligadas em ordem
const CONNECTIONS: Array<[string, string]> = [
  // Horizontal Fase 1 (1→2→3→4→5→6)
  ['vocabulary', 'x11'],
  ['x11', 'x12'],
  ['x12', 'nikhilam_complement'],
  ['nikhilam_complement', 'ekadhikena'],
  ['ekadhikena', 'beejank'],

  // Horizontal Fase 2 (7→8→9→10→11→12)
  ['x6', 'x7'],
  ['x7', 'x5'],
  ['x5', 'nikhilam_mult'],
  ['nikhilam_mult', 'ekanyunena'],
  ['ekanyunena', 'technique_pick'],

  // Horizontal Fase 3 (13→14→15→16→17→18→19)
  ['x9', 'x8'],
  ['x8', 'x4'],
  ['x4', 'x3'],
  ['x3', 'nikhilam_above'],
  ['nikhilam_above', 'urdhva_2x2'],
  ['urdhva_2x2', 'yaavadunam'],

  // Horizontal Fase 4 (20→21→22→23→24→25)
  ['two_hand', 'fast_add'],
  ['fast_add', 'urdhva_3x3'],
  ['urdhva_3x3', 'nikhilam_mixed'],
  ['nikhilam_mixed', 'division'],
  ['division', 'applications'],

  // Vertical Fase 1 → Fase 2
  ['vocabulary', 'x6'],
  ['x11', 'x7'],
  ['x12', 'x5'],
  ['nikhilam_complement', 'nikhilam_mult'],
  ['ekadhikena', 'ekanyunena'],
  ['beejank', 'technique_pick'],

  // Vertical Fase 2 → Fase 3
  ['x6', 'x9'],
  ['x7', 'x8'],
  ['x5', 'x4'],
  ['nikhilam_mult', 'x3'],
  ['ekanyunena', 'nikhilam_above'],
  ['technique_pick', 'urdhva_2x2'],
  ['technique_pick', 'yaavadunam'],

  // Vertical Fase 3 → Fase 4
  ['x9', 'two_hand'],
  ['x8', 'fast_add'],
  ['x4', 'urdhva_3x3'],
  ['x3', 'nikhilam_mixed'],
  ['nikhilam_above', 'division'],
  ['urdhva_2x2', 'division'],
  ['yaavadunam', 'applications'],

  // Diagonais de reforço (criam a "face" do poliedro)
  ['vocabulary', 'x7'],
  ['x11', 'x5'],
  ['nikhilam_complement', 'ekanyunena'],
  ['ekadhikena', 'technique_pick'],
  ['x7', 'x4'],
  ['nikhilam_mult', 'nikhilam_above'],
  ['x8', 'urdhva_3x3'],
  ['nikhilam_above', 'nikhilam_mixed'],
]

const STATUS_COLORS: Record<NodeStatus, { bg: string; border: string; glow: string }> = {
  locked:      { bg: '#1A1A26', border: 'rgba(255,255,255,0.08)', glow: 'none' },
  available:   { bg: 'rgba(124,58,237,0.15)', border: 'rgba(124,58,237,0.5)', glow: '0 0 16px rgba(124,58,237,0.4)' },
  in_progress: { bg: 'rgba(124,58,237,0.25)', border: '#7C3AED', glow: '0 0 20px rgba(124,58,237,0.5)' },
  completed:   { bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.5)', glow: '0 0 12px rgba(16,185,129,0.3)' },
  mastered:    { bg: 'rgba(245,158,11,0.2)',  border: '#F59E0B', glow: '0 0 20px rgba(245,158,11,0.5)' },
}

const STATUS_ICONS: Record<NodeStatus, string> = {
  locked:      '🔒',
  available:   '◈',
  in_progress: '▶',
  completed:   '✓',
  mastered:    '★',
}

const STATUS_LABELS_PT: Record<NodeStatus, string> = {
  locked:      'Bloqueado',
  available:   'Disponível',
  in_progress: 'Em progresso',
  completed:   'Concluído',
  mastered:    'Dominado',
}

// Número global de cada módulo (posição no currículo, começando em 1)
const MODULE_NUMBERS: Record<string, number> = {}
CURRICULUM.forEach((m, i) => { MODULE_NUMBERS[m.technique] = i + 1 })

interface NodeDetailPanelProps {
  module: ModuleDefinition
  status: NodeStatus
  isMobile: boolean
  isNarrow: boolean
  onClose: () => void
  onStart: () => void
}

function NodeDetailPanel({ module, status, isMobile, isNarrow, onClose, onStart }: NodeDetailPanelProps) {
  const mobileBottomOffset = isNarrow ? 96 : 90
  return (
    <motion.div
      style={{
        ...styles.detailPanel,
        ...(isMobile
          ? {
            right: 0,
            left: 0,
            bottom: `calc(${mobileBottomOffset}px + env(safe-area-inset-bottom))`,
            top: 'auto',
            transform: 'none',
            width: '100%',
            borderRadius: 18,
            borderLeft: 'none',
            borderRight: 'none',
            borderBottom: '1px solid rgba(124,58,237,0.3)',
            maxHeight: `calc(100vh - ${mobileBottomOffset + 22}px - env(safe-area-inset-bottom))`,
            overflowY: 'auto',
            padding: '20px 16px 26px',
          }
          : {
            top: 20,
            bottom: 20,
            transform: 'none',
            maxHeight: 'calc(100vh - 40px)',
            overflowY: 'auto',
            padding: '24px 22px 24px',
          }),
      }}
      initial={isMobile ? { y: 28, opacity: 0 } : { x: 40, opacity: 0 }}
      animate={isMobile ? { y: 0, opacity: 1 } : { x: 0, opacity: 1 }}
      exit={isMobile ? { y: 24, opacity: 0 } : { x: 40, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <button onClick={onClose} style={{ ...styles.closeBtn, top: isMobile ? 10 : 14, right: isMobile ? 12 : 14 }}>✕</button>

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

      {status === 'locked' ? (
        <div style={styles.lockedMsg}>
          🔒 Complete os módulos anteriores para desbloquear
        </div>
      ) : (
        <button
          onClick={onStart}
          style={styles.startBtn}
        >
          {status === 'completed' || status === 'mastered' ? 'Revisar' : 'Iniciar'} →
        </button>
      )}
    </motion.div>
  )
}

export default function SkillTreePage() {
  const { user, plan, isAdmin } = useAuth()
  const { getModuleStatus } = useProgress(user?.id, plan, isAdmin)
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)
  const [selected, setSelected] = useState<ModuleDefinition | null>(null)

  return (
    <AppShell>
      <div style={{ ...styles.page, padding: isMobile ? (isNarrow ? '14px 12px' : '16px 14px') : '32px 32px', gap: isMobile ? 14 : 20 }}>
        <div style={{ ...styles.header, flexDirection: isMobile ? 'column' : 'row', gap: isMobile ? 10 : 0 }}>
          <div>
            <h1 style={{ ...styles.title, fontSize: isMobile ? 24 : 28 }}>Mapa de Técnicas</h1>
            <p style={{ ...styles.subtitle, fontSize: isMobile ? 14 : 15 }}>Sua jornada do básico ao domínio absoluto</p>
          </div>
          <div style={{ ...styles.legend, justifyContent: isMobile ? 'flex-start' : 'flex-end' }}>
            {Object.entries(STATUS_COLORS).map(([status, colors]) => (
              <div key={status} style={styles.legendItem}>
                <div style={{
                  width: 10, height: 10, borderRadius: '50%',
                  background: colors.bg, border: `1.5px solid ${colors.border}`,
                }} />
                <span style={{ ...styles.legendLabel, fontSize: isMobile ? 12.5 : 12 }}>{STATUS_LABELS_PT[status as NodeStatus]}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ ...styles.canvasWrapper, minHeight: isMobile ? 560 : 680 }}>
          {/* SVG de conexões */}
          <svg
            style={styles.connectionSvg}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <defs>
              <filter id="glow">
                <feGaussianBlur stdDeviation="0.5" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {CONNECTIONS.map(([from, to]) => {
              const p1 = NODE_POSITIONS[from]
              const p2 = NODE_POSITIONS[to]
              if (!p1 || !p2) return null

              const fromStatus = getModuleStatus(
                CURRICULUM.find(m => m.technique === from)?.technique ?? ''
              )
              const toStatus = getModuleStatus(
                CURRICULUM.find(m => m.technique === to)?.technique ?? ''
              )
              const isActive = fromStatus !== 'locked' && toStatus !== 'locked'

              return (
                <line
                  key={`${from}-${to}`}
                  x1={p1.x} y1={p1.y}
                  x2={p2.x} y2={p2.y}
                  stroke={isActive ? 'rgba(124,58,237,0.3)' : 'rgba(255,255,255,0.04)'}
                  strokeWidth={isActive ? '0.4' : '0.2'}
                  filter={isActive ? 'url(#glow)' : undefined}
                />
              )
            })}
          </svg>

          {/* Nodes */}
          {CURRICULUM.map((module) => {
            const pos = NODE_POSITIONS[module.technique]
            if (!pos) return null

            const status = getModuleStatus(module.technique) as NodeStatus
            const colors = STATUS_COLORS[status]
            const isSelected = selected?.technique === module.technique

            return (
              <motion.button
                key={module.technique}
                style={{
                  ...styles.node,
                  width: isMobile ? 38 : 42,
                  height: isMobile ? 38 : 42,
                  left: `${pos.x}%`,
                  top:  `${pos.y}%`,
                  background: colors.bg,
                  border: `1.5px solid ${colors.border}`,
                  boxShadow: isSelected
                    ? `${colors.glow}, 0 0 0 3px rgba(124,58,237,0.4)`
                    : colors.glow,
                }}
                className={status === 'available' ? 'pulse-available' : ''}
                onClick={() => setSelected(isSelected ? null : module)}
                whileHover={{ scale: 1.15, transition: { duration: 0.15 } }}
                whileTap={{ scale: 0.95 }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: Math.random() * 0.4, type: 'spring', stiffness: 300 }}
                title={module.title}
              >
                <span style={{ ...styles.nodeIcon, fontSize: isMobile ? 15 : 16 }}>{STATUS_ICONS[status]}</span>
                {status === 'mastered' && (
                  <div style={styles.masteredStar} className="glow-gold">★</div>
                )}
                <span style={{
                  position: 'absolute',
                  bottom: isMobile ? -18 : -20,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  fontFamily: '"DM Mono", monospace',
                  fontSize: isMobile ? 12 : 11,
                  fontWeight: 700,
                  color: status === 'locked' ? 'rgba(255,255,255,0.35)' : '#A78BFA',
                  background: 'rgba(10,10,15,0.75)',
                  padding: '1px 5px',
                  borderRadius: 4,
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                  lineHeight: 1.4,
                }}>
                  {MODULE_NUMBERS[module.technique]}
                </span>
              </motion.button>
            )
          })}

          {/* Phase labels */}
          {([
            { phase: 1, top: '4%',  label: 'F1 — Fundações'  },
            { phase: 2, top: '30%', label: 'F2 — Expansão'   },
            { phase: 3, top: '56%', label: 'F3 — Integração' },
            { phase: 4, top: '79%', label: 'F4 — Domínio'    },
          ] as const).map(({ phase, top, label }) => (
            <div key={phase} style={{ ...styles.phaseLabel, top, left: isMobile ? '2%' : '1%', fontSize: isMobile ? 11 : 12 }}>
              {label}
            </div>
          ))}
        </div>

        {/* Detail panel */}
        <AnimatePresence>
          {selected && (
            <NodeDetailPanel
              module={selected}
              status={getModuleStatus(selected.technique) as NodeStatus}
              isMobile={isMobile}
              isNarrow={isNarrow}
              onClose={() => setSelected(null)}
              onStart={() => navigate(`/lesson/${selected.technique}/0`)}
            />
          )}
        </AnimatePresence>
      </div>
    </AppShell>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    padding: '32px 32px',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
    position: 'relative',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  title: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 28,
    fontWeight: 800,
    color: '#F8F8FF',
    margin: 0,
    letterSpacing: '-0.5px',
  },
  subtitle: {
    fontSize: 15,
    color: '#9CA3AF',
    margin: '4px 0 0',
  },
  legend: {
    display: 'flex',
    gap: 12,
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
  },
  legendLabel: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  canvasWrapper: {
    flex: 1,
    background: '#0D0D16',
    border: '1px solid rgba(255,255,255,0.06)',
    borderRadius: 20,
    position: 'relative',
    overflow: 'hidden',
    minHeight: 680,
  },
  connectionSvg: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  },
  node: {
    position: 'absolute',
    transform: 'translate(-50%, -50%)',
    width: 42,
    height: 42,
    borderRadius: '50%',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'box-shadow 0.2s',
    zIndex: 2,
  },
  nodeIcon: {
    fontSize: 16,
    color: '#F8F8FF',
    lineHeight: 1,
  },
  masteredStar: {
    position: 'absolute',
    top: -6,
    right: -6,
    fontSize: 12,
    color: '#F59E0B',
  },
  phaseLabel: {
    position: 'absolute',
    fontFamily: '"DM Mono", monospace',
    fontSize: 12,
    fontWeight: 600,
    color: 'rgba(167,139,250,0.62)',
    letterSpacing: '1px',
    pointerEvents: 'none',
  },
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
    boxShadow: '0 0 40px rgba(0,0,0,0.6)',
    pointerEvents: 'auto',
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    background: 'none',
    border: 'none',
    color: '#6B7280',
    cursor: 'pointer',
    fontSize: 16,
    padding: 4,
  },
  detailPhase: {
    fontSize: 12,
    color: '#A78BFA',
    fontWeight: 600,
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
    marginBottom: 8,
    fontFamily: '"DM Mono", monospace',
  },
  detailTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 20,
    fontWeight: 700,
    color: '#F8F8FF',
    margin: '0 0 10px',
    letterSpacing: '-0.3px',
  },
  detailDesc: {
    fontSize: 14,
    color: '#D1D5DB',
    lineHeight: 1.6,
    margin: '0 0 16px',
  },
  detailMeta: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    marginBottom: 20,
    padding: '12px 14px',
    background: 'rgba(255,255,255,0.03)',
    borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.06)',
  },
  detailMetaItem: {
    fontSize: 13,
    color: '#F8F8FF',
  },
  lockedMsg: {
    padding: '10px 14px',
    background: 'rgba(255,255,255,0.04)',
    borderRadius: 10,
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  startBtn: {
    width: '100%',
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF',
    border: 'none',
    borderRadius: 10,
    padding: '12px 20px',
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: '"Syne", system-ui, sans-serif',
    letterSpacing: '0.02em',
    transition: 'all 0.2s',
    boxShadow: '0 0 20px rgba(124,58,237,0.35)',
  },
}
