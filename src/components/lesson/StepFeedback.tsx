// ============================================================
// CalcMaster — StepFeedback
// Feedback específico por tipo de erro com shake animation
// ============================================================

import { motion, AnimatePresence } from 'framer-motion'
import type { Variants } from 'framer-motion'

interface StepFeedbackProps {
  isCorrect: boolean | null
  errorExplanation?: string
  hint?: string
  correctAnswer?: number
}

const shakeVariants: Variants = {
  initial: { x: 0 },
  shake: {
    x: [0, -8, 8, -6, 6, -4, 4, 0],
    transition: { duration: 0.45, ease: 'easeInOut' },
  },
}

const fadeSlide = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0 },
  exit:    { opacity: 0, y: 4 },
}

export default function StepFeedback({ isCorrect, errorExplanation, hint, correctAnswer }: StepFeedbackProps) {
  if (isCorrect === null) return null

  return (
    <AnimatePresence mode="wait">
      {isCorrect ? (
        <motion.div
          key="correct"
          {...fadeSlide}
          transition={{ duration: 0.25 }}
          style={styles.correct}
        >
          <span style={styles.correctIcon}>✓</span>
          <span style={styles.correctText}>Correto!</span>
        </motion.div>
      ) : (
        <motion.div
          key="incorrect"
          variants={shakeVariants}
          initial="initial"
          animate="shake"
          style={styles.incorrect}
        >
          <motion.div {...fadeSlide} transition={{ duration: 0.2 }} style={styles.incorrectHeader}>
            <span style={styles.incorrectIcon}>✗</span>
            <span style={styles.incorrectText}>
              {correctAnswer !== undefined
                ? `Resposta correta: ${correctAnswer}`
                : 'Tente novamente'}
            </span>
          </motion.div>

          {errorExplanation && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
              style={styles.explanation}
            >
              {errorExplanation}
            </motion.div>
          )}

          {hint && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.25 }}
              style={styles.hint}
            >
              <span style={styles.hintIcon}>💡</span>
              {hint}
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const styles: Record<string, React.CSSProperties> = {
  correct: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '12px 16px',
    background: 'rgba(16,185,129,0.1)',
    border: '1px solid rgba(16,185,129,0.3)',
    borderRadius: 10,
    marginTop: 12,
  },
  correctIcon: {
    width: 22,
    height: 22,
    borderRadius: '50%',
    background: '#10B981',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 13,
    fontWeight: 700,
    flexShrink: 0,
  } as React.CSSProperties,
  correctText: {
    fontFamily: '"Outfit", system-ui, sans-serif',
    fontSize: 15,
    fontWeight: 600,
    color: '#10B981',
  },
  incorrect: {
    padding: '12px 16px',
    background: 'rgba(239,68,68,0.08)',
    border: '1px solid rgba(239,68,68,0.25)',
    borderRadius: 10,
    marginTop: 12,
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  incorrectHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  incorrectIcon: {
    width: 22,
    height: 22,
    borderRadius: '50%',
    background: '#EF4444',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 13,
    fontWeight: 700,
    flexShrink: 0,
  } as React.CSSProperties,
  incorrectText: {
    fontFamily: '"Outfit", system-ui, sans-serif',
    fontSize: 15,
    fontWeight: 600,
    color: '#EF4444',
  },
  explanation: {
    fontSize: 13,
    color: '#F8F8FF',
    lineHeight: 1.5,
    paddingLeft: 32,
  },
  hint: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 6,
    fontSize: 12,
    color: '#9CA3AF',
    paddingLeft: 32,
    fontStyle: 'italic',
  },
  hintIcon: {
    fontSize: 13,
    flexShrink: 0,
  },
}
