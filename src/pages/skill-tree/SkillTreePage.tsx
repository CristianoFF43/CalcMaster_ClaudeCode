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

// ── Conexões — malha poliédrica (diamantes + diagonais alternadas) ─────
// Padrão: conexões horizontais formam os "anéis" de cada fase;
// diagonais alternadas entre fases criam facetas triangulares que
// reproduzem a projeção de um poliedro (icosaedro / geodésica).
const CONNECTIONS: Array<[string, string]> = [
  // ── Horizontal Fase 1 ──────────────────────────────────────────────
  ['vocabulary', 'x11'],
  ['x11', 'x12'],
  ['x12', 'nikhilam_complement'],
  ['nikhilam_complement', 'ekadhikena'],
  ['ekadhikena', 'beejank'],

  // ── Horizontal Fase 2 ──────────────────────────────────────────────
  ['x6', 'x7'],
  ['x7', 'x5'],
  ['x5', 'nikhilam_mult'],
  ['nikhilam_mult', 'ekanyunena'],
  ['ekanyunena', 'technique_pick'],

  // ── Horizontal Fase 3 ──────────────────────────────────────────────
  ['x9', 'x8'],
  ['x8', 'x4'],
  ['x4', 'x3'],
  ['x3', 'nikhilam_above'],
  ['nikhilam_above', 'urdhva_2x2'],
  ['urdhva_2x2', 'yaavadunam'],

  // ── Horizontal Fase 4 ──────────────────────────────────────────────
  ['two_hand', 'fast_add'],
  ['fast_add', 'urdhva_3x3'],
  ['urdhva_3x3', 'nikhilam_mixed'],
  ['nikhilam_mixed', 'division'],
  ['division', 'applications'],

  // ── F1 → F2: diamantes alternados (↘ e ↙ criam facetas triangulares)
  ['vocabulary',           'x6'],            // âncora esquerda (↓)
  ['vocabulary',           'x7'],            // ↘
  ['x11',                  'x6'],            // ↙  △ vocabulary-x11-x6
  ['x11',                  'x5'],            // ↘
  ['x12',                  'x7'],            // ↙  △ x11-x12-x7
  ['x12',                  'nikhilam_mult'], // ↘
  ['nikhilam_complement',  'x5'],            // ↙  △ x12-nikhilam_complement-x5
  ['nikhilam_complement',  'ekanyunena'],    // ↘
  ['ekadhikena',           'nikhilam_mult'], // ↙  △ nikhilam_complement-ekadhikena-nikhilam_mult
  ['ekadhikena',           'technique_pick'],// ↘
  ['beejank',              'ekanyunena'],    // ↙  △ ekadhikena-beejank-ekanyunena
  ['beejank',              'technique_pick'],// âncora direita (↓)

  // ── F2 → F3: diamantes alternados ─────────────────────────────────
  ['x6',           'x9'],            // âncora esquerda (↓)
  ['x6',           'x8'],            // ↘
  ['x7',           'x9'],            // ↙  △ x6-x7-x9
  ['x7',           'x4'],            // ↘
  ['x5',           'x8'],            // ↙  △ x7-x5-x8
  ['x5',           'x3'],            // ↘
  ['nikhilam_mult','x4'],            // ↙  △ x5-nikhilam_mult-x4
  ['nikhilam_mult','nikhilam_above'],// ↘
  ['ekanyunena',   'x3'],            // ↙  △ nikhilam_mult-ekanyunena-x3
  ['ekanyunena',   'urdhva_2x2'],   // ↘
  ['technique_pick','nikhilam_above'],// ↙  △ ekanyunena-technique_pick-nikhilam_above
  ['technique_pick','yaavadunam'],   // âncora direita (↘)

  // ── F3 → F4: diamantes alternados ─────────────────────────────────
  ['x9',           'two_hand'],      // âncora esquerda (↓)
  ['x9',           'fast_add'],      // ↘
  ['x8',           'two_hand'],      // ↙  △ x9-x8-two_hand
  ['x8',           'urdhva_3x3'],   // ↘
  ['x4',           'fast_add'],      // ↙  △ x8-x4-fast_add
  ['x4',           'nikhilam_mixed'],// ↘
  ['x3',           'urdhva_3x3'],   // ↙  △ x4-x3-urdhva_3x3
  ['x3',           'division'],      // ↘
  ['nikhilam_above','nikhilam_mixed'],// ↙  △ x3-nikhilam_above-nikhilam_mixed
  ['nikhilam_above','applications'], // ↘
  ['urdhva_2x2',   'division'],      // ↙  △ nikhilam_above-urdhva_2x2-division
  ['urdhva_2x2',   'applications'], // ↘
  ['yaavadunam',   'applications'],  // âncora direita (↓)
]

// Curva de Bézier quadrática suave entre dois pontos do SVG viewBox 0-100.
// O ponto de controle é deslocado perpendicularmente ao segmento,
// dando o aspecto orgânico de aresta poliédrica.
function makeCurvedPath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.sqrt(dx * dx + dy * dy)
  if (len === 0) return `M ${x1},${y1} L ${x2},${y2}`
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  const curve = Math.min(len * 0.12, 3.5)
  const px = (-dy / len) * curve
  const py = (dx / len) * curve
  return `M ${x1},${y1} Q ${mx + px},${my + py} ${x2},${y2}`
}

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

  const F1_FREE_TECHNIQUES = ['vocabulary', 'x11', 'x12', 'nikhilam_complement', 'ekadhikena']
  const f1CompletedCount = F1_FREE_TECHNIQUES.filter(t => {
    const s = getModuleStatus(t)
    return s === 'completed' || s === 'mastered'
  }).length
  const f1QuizUnlocked = f1CompletedCount >= 4

  const F2_TECHNIQUES = ['x6', 'x7', 'x5', 'nikhilam_mult', 'ekanyunena']
  const f2CompletedCount = F2_TECHNIQUES.filter(t => {
    const s = getModuleStatus(t)
    return s === 'completed' || s === 'mastered'
  }).length
  const f2QuizUnlocked = f2CompletedCount >= 4

  const F3_TECHNIQUES = ['x9', 'x8', 'x4', 'x3', 'nikhilam_above', 'urdhva_2x2', 'yaavadunam']
  const f3CompletedCount = F3_TECHNIQUES.filter(t => {
    const s = getModuleStatus(t)
    return s === 'completed' || s === 'mastered'
  }).length
  const f3QuizUnlocked = f3CompletedCount >= 5

  const F4_TECHNIQUES = ['two_hand', 'fast_add', 'urdhva_3x3', 'nikhilam_mixed', 'division', 'applications']
  const f4CompletedCount = F4_TECHNIQUES.filter(t => {
    const s = getModuleStatus(t)
    return s === 'completed' || s === 'mastered'
  }).length
  const f4QuizUnlocked = f4CompletedCount >= 4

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

        <div style={{ ...styles.canvasWrapper, minHeight: isMobile ? (isNarrow ? 520 : 580) : 680 }}>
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
                <path
                  key={`${from}-${to}`}
                  d={makeCurvedPath(p1.x, p1.y, p2.x, p2.y)}
                  stroke={isActive ? 'rgba(167,139,250,0.55)' : 'rgba(255,255,255,0.07)'}
                  strokeWidth={isActive ? '0.38' : '0.18'}
                  strokeLinecap="round"
                  fill="none"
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

        {/* Simulados de fase — banners abaixo do mapa */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, paddingBottom: isMobile ? 8 : 12 }}>
          {f1QuizUnlocked ? (
            <button
              onClick={() => navigate('/phase-quiz/1')}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: isMobile ? '10px 20px' : '12px 28px',
                background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
                border: '1.5px solid rgba(167,139,250,0.4)',
                borderRadius: 10, color: '#fff',
                fontSize: isMobile ? 14 : 15, fontWeight: 700, cursor: 'pointer',
                boxShadow: '0 0 20px rgba(124,58,237,0.35)',
              }}
            >
              <span>⚡</span>
              <span>Simulado F1 — Testar conhecimentos</span>
              <span style={{ color: '#c4b5fd' }}>→</span>
            </button>
          ) : (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: isMobile ? '8px 16px' : '10px 22px',
              background: 'rgba(39,39,42,0.6)',
              border: '1px solid #3f3f46',
              borderRadius: 999, color: '#71717a', fontSize: 13,
            }}>
              <span>🔒</span>
              <span>Simulado F1 — {f1CompletedCount}/5 módulos concluídos para desbloquear</span>
            </div>
          )}

          {f2QuizUnlocked ? (
            <button
              onClick={() => navigate('/phase-quiz/2')}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: isMobile ? '10px 20px' : '12px 28px',
                background: 'linear-gradient(135deg, #0e7490, #0369a1)',
                border: '1.5px solid rgba(103,232,249,0.3)',
                borderRadius: 10, color: '#fff',
                fontSize: isMobile ? 14 : 15, fontWeight: 700, cursor: 'pointer',
                boxShadow: '0 0 20px rgba(14,116,144,0.35)',
              }}
            >
              <span>⚡</span>
              <span>Simulado F2 — Testar conhecimentos</span>
              <span style={{ color: '#67e8f9' }}>→</span>
            </button>
          ) : (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: isMobile ? '8px 16px' : '10px 22px',
              background: 'rgba(39,39,42,0.6)',
              border: '1px solid #3f3f46',
              borderRadius: 999, color: '#71717a', fontSize: 13,
            }}>
              <span>🔒</span>
              <span>Simulado F2 — {f2CompletedCount}/5 módulos concluídos para desbloquear</span>
            </div>
          )}

          {f3QuizUnlocked ? (
            <button
              onClick={() => navigate('/phase-quiz/3')}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: isMobile ? '10px 20px' : '12px 28px',
                background: 'linear-gradient(135deg, #065f46, #047857)',
                border: '1.5px solid rgba(52,211,153,0.3)',
                borderRadius: 10, color: '#fff',
                fontSize: isMobile ? 14 : 15, fontWeight: 700, cursor: 'pointer',
                boxShadow: '0 0 20px rgba(6,95,70,0.35)',
              }}
            >
              <span>⚡</span>
              <span>Simulado F3 — Testar conhecimentos</span>
              <span style={{ color: '#6ee7b7' }}>→</span>
            </button>
          ) : (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: isMobile ? '8px 16px' : '10px 22px',
              background: 'rgba(39,39,42,0.6)',
              border: '1px solid #3f3f46',
              borderRadius: 999, color: '#71717a', fontSize: 13,
            }}>
              <span>🔒</span>
              <span>Simulado F3 — {f3CompletedCount}/7 módulos concluídos para desbloquear</span>
            </div>
          )}

          {f4QuizUnlocked ? (
            <button
              onClick={() => navigate('/phase-quiz/4')}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: isMobile ? '10px 20px' : '12px 28px',
                background: 'linear-gradient(135deg, #92400e, #b45309)',
                border: '1.5px solid rgba(251,191,36,0.3)',
                borderRadius: 10, color: '#fff',
                fontSize: isMobile ? 14 : 15, fontWeight: 700, cursor: 'pointer',
                boxShadow: '0 0 20px rgba(146,64,14,0.35)',
              }}
            >
              <span>⚡</span>
              <span>Simulado F4 — Testar conhecimentos</span>
              <span style={{ color: '#fcd34d' }}>→</span>
            </button>
          ) : (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: isMobile ? '8px 16px' : '10px 22px',
              background: 'rgba(39,39,42,0.6)',
              border: '1px solid #3f3f46',
              borderRadius: 999, color: '#71717a', fontSize: 13,
            }}>
              <span>🔒</span>
              <span>Simulado F4 — {f4CompletedCount}/6 módulos concluídos para desbloquear</span>
            </div>
          )}
        </div>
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
