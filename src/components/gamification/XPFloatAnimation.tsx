// ============================================================
// CalcMaster — XP Float Animation
// Número de XP que flutua para a barra ao ganhar pontos
// ============================================================

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface XPFloatProps {
  amount: number
  multiplier?: number
  onComplete?: () => void
}

export default function XPFloatAnimation({ amount, multiplier = 1, onComplete }: XPFloatProps) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const t = setTimeout(() => {
      setVisible(false)
      onComplete?.()
    }, 1600)
    return () => clearTimeout(t)
  }, [onComplete])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 0, scale: 0.6 }}
          animate={{ opacity: 1, y: -60, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          style={styles.container}
          aria-live="polite"
        >
          <span style={styles.plus}>+</span>
          <span style={styles.amount}>{amount}</span>
          <span style={styles.label}>XP</span>
          {multiplier > 1 && (
            <motion.span
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              style={styles.multiplier}
            >
              ×{multiplier}
            </motion.span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'fixed',
    top: '40%',
    left: '50%',
    transform: 'translateX(-50%)',
    display: 'flex',
    alignItems: 'baseline',
    gap: 4,
    pointerEvents: 'none',
    zIndex: 9999,
    filter: 'drop-shadow(0 0 16px rgba(124,58,237,0.8))',
  },
  plus: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 24,
    fontWeight: 700,
    color: '#A855F7',
  },
  amount: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 40,
    fontWeight: 500,
    color: '#F8F8FF',
    letterSpacing: '-1px',
  },
  label: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 18,
    fontWeight: 700,
    color: '#7C3AED',
    alignSelf: 'center',
  },
  multiplier: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 14,
    color: '#F59E0B',
    background: 'rgba(245,158,11,0.15)',
    padding: '2px 8px',
    borderRadius: 6,
    alignSelf: 'center',
  },
}
