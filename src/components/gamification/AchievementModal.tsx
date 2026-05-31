// ============================================================
// CalcMaster — Achievement Modal
// Cinematic achievement unlock com confetti
// ============================================================

import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface Achievement {
  id: string
  title: string
  description: string
  icon: string
  xpBonus: number
}

interface AchievementModalProps {
  achievement: Achievement | null
  onClose: () => void
}

// Simple canvas confetti
function useConfetti(active: boolean) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef<number>(0)

  useEffect(() => {
    if (!active || !canvasRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')!
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const COLORS = ['#7C3AED', '#A855F7', '#F59E0B', '#10B981', '#F8F8FF', '#EC4899']
    const particles = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height * 0.4,
      vx: (Math.random() - 0.5) * 6,
      vy: Math.random() * 3 + 2,
      size: Math.random() * 8 + 4,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 8,
      opacity: 1,
    }))

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      let alive = false
      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.08
        p.rotation += p.rotationSpeed
        p.opacity -= 0.008
        if (p.opacity > 0) {
          alive = true
          ctx.save()
          ctx.globalAlpha = Math.max(0, p.opacity)
          ctx.translate(p.x, p.y)
          ctx.rotate((p.rotation * Math.PI) / 180)
          ctx.fillStyle = p.color
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
          ctx.restore()
        }
      }
      if (alive) animRef.current = requestAnimationFrame(render)
    }

    render()
    return () => cancelAnimationFrame(animRef.current)
  }, [active])

  return canvasRef
}

export default function AchievementModal({ achievement, onClose }: AchievementModalProps) {
  const canvasRef = useConfetti(!!achievement)

  useEffect(() => {
    if (!achievement) return
    const t = setTimeout(onClose, 5000)
    return () => clearTimeout(t)
  }, [achievement, onClose])

  return (
    <AnimatePresence>
      {achievement && (
        <>
          {/* Confetti canvas */}
          <canvas
            ref={canvasRef}
            style={{
              position: 'fixed', inset: 0,
              pointerEvents: 'none',
              zIndex: 10000,
            }}
          />

          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={styles.backdrop}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.4, y: 60 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: -20 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            style={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-label={`Conquista desbloqueada: ${achievement.title}`}
          >
            {/* Glow ring */}
            <div style={styles.glowRing} />

            {/* Unlocked label */}
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              style={styles.unlockedLabel}
            >
              ◆ CONQUISTA DESBLOQUEADA
            </motion.div>

            {/* Icon */}
            <motion.div
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.15, type: 'spring', stiffness: 400, damping: 20 }}
              style={styles.iconWrap}
            >
              <span style={styles.icon}>{achievement.icon}</span>
            </motion.div>

            {/* Text */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div style={styles.title}>{achievement.title}</div>
              <div style={styles.description}>{achievement.description}</div>
            </motion.div>

            {/* XP Bonus */}
            {achievement.xpBonus > 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.45 }}
                style={styles.xpBonus}
              >
                +{achievement.xpBonus} XP bônus
              </motion.div>
            )}

            {/* Close hint */}
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              onClick={onClose}
              style={styles.closeBtn}
            >
              Continuar
            </motion.button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

const styles: Record<string, React.CSSProperties> = {
  backdrop: {
    position: 'fixed', inset: 0,
    background: 'rgba(0,0,0,0.75)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    zIndex: 9998,
  },
  modal: {
    position: 'fixed',
    top: '50%', left: '50%',
    transform: 'translate(-50%, -50%)',
    zIndex: 9999,
    background: '#12121A',
    border: '1px solid rgba(124,58,237,0.4)',
    borderRadius: 24,
    padding: 'clamp(24px, 6vw, 40px) clamp(20px, 6vw, 48px)',
    width: 'min(420px, calc(100vw - 32px))',
    maxHeight: 'calc(100dvh - 32px - env(safe-area-inset-top) - env(safe-area-inset-bottom))',
    overflowY: 'auto',
    textAlign: 'center',
    boxShadow: '0 0 60px rgba(124,58,237,0.3), 0 24px 64px rgba(0,0,0,0.6)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
  },
  glowRing: {
    position: 'absolute',
    inset: -2,
    borderRadius: 26,
    background: 'linear-gradient(135deg, rgba(124,58,237,0.6), rgba(168,85,247,0.3), rgba(124,58,237,0.6))',
    zIndex: -1,
    filter: 'blur(8px)',
  },
  unlockedLabel: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 11,
    fontWeight: 500,
    letterSpacing: '0.15em',
    color: '#7C3AED',
    textTransform: 'uppercase',
  },
  iconWrap: {
    width: 88,
    height: 88,
    borderRadius: '50%',
    background: 'rgba(124,58,237,0.15)',
    border: '2px solid rgba(124,58,237,0.4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 30px rgba(124,58,237,0.4)',
  },
  icon: { fontSize: 44, lineHeight: 1 },
  title: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 22,
    fontWeight: 700,
    color: '#F8F8FF',
    marginBottom: 6,
  },
  description: {
    fontSize: 14,
    color: '#9CA3AF',
    lineHeight: 1.5,
  },
  xpBonus: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 13,
    color: '#F59E0B',
    background: 'rgba(245,158,11,0.12)',
    border: '1px solid rgba(245,158,11,0.2)',
    borderRadius: 8,
    padding: '6px 16px',
  },
  closeBtn: {
    marginTop: 4,
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF',
    border: 'none',
    borderRadius: 10,
    padding: '10px 32px',
    fontSize: 14,
    fontWeight: 600,
    fontFamily: '"Outfit", system-ui, sans-serif',
    cursor: 'pointer',
    letterSpacing: '0.02em',
  },
}
