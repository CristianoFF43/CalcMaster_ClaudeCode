// ============================================================
// CalcMaster — ExerciseRenderer
// Renderiza exercício passo-a-passo com input para fill_step
// ============================================================

import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import type { GeneratedExercise } from '@/types/exercise.types'
import { validateStepAnswer, validateFullAnswer } from '@/lib/validators'
import StepFeedback from './StepFeedback'

interface ExerciseRendererProps {
  exercise: GeneratedExercise
  onCorrect: (xpEarned: number) => void
  onWrong: () => void
  mode: 'guided' | 'fill_step' | 'full_answer' | 'speed'
  multiplier?: number
}

export default function ExerciseRenderer({
  exercise,
  onCorrect,
  onWrong,
  mode,
  multiplier = 1,
}: ExerciseRendererProps) {
  const [inputValue, setInputValue] = useState('')
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean | null
    errorExplanation?: string
    hint?: string
    correctAnswer?: number
  }>({ isCorrect: null })
  const [currentStepIdx, setCurrentStepIdx] = useState(0)
  const [completedSteps, setCompletedSteps] = useState<number[]>([])
  const [attempts, setAttempts] = useState(0)
  const [isLocked, setIsLocked] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setInputValue('')
    setFeedback({ isCorrect: null })
    setCurrentStepIdx(0)
    setCompletedSteps([])
    setAttempts(0)
    setIsLocked(false)
  }, [exercise.id, mode])

  useEffect(() => {
    inputRef.current?.focus()
  }, [exercise.id, currentStepIdx, mode])

  const baseXP = 10
  const maxXP = baseXP * multiplier
  const xpWithPenalty = Math.max(4, maxXP - attempts * 2)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isLocked) return
    const val = parseInt(inputValue.trim(), 10)
    if (isNaN(val)) return

    if (mode === 'full_answer' || mode === 'speed') {
      const result = validateFullAnswer(val, exercise.correctAnswer, exercise.operandA, exercise.operandB, exercise.technique)
      setAttempts(a => a + 1)
      if (result.isCorrect) {
        setFeedback({ isCorrect: true })
        setIsLocked(true)
        setTimeout(() => onCorrect(xpWithPenalty), 600)
      } else {
        setFeedback({
          isCorrect: false,
          errorExplanation: result.errorExplanation,
          hint: result.hint,
          correctAnswer: result.correctAnswer,
        })
        onWrong()
        if (attempts >= 1) {
          setTimeout(() => onCorrect(4), 1200)
        }
      }
    } else if (mode === 'fill_step') {
      const stepIdx = exercise.stepToFill ?? 0
      const step = exercise.steps[stepIdx]
      if (!step) return

      const result = validateStepAnswer(val, step, exercise.technique)
      setAttempts(a => a + 1)
      if (result.isCorrect) {
        setFeedback({ isCorrect: true })
        setCompletedSteps(prev => [...prev, stepIdx])
        setIsLocked(true)
        setTimeout(() => onCorrect(xpWithPenalty), 600)
      } else {
        setFeedback({
          isCorrect: false,
          errorExplanation: result.errorExplanation,
          hint: result.hint,
          correctAnswer: step.digit_written,
        })
        onWrong()
      }
    } else if (mode === 'guided') {
      const step = exercise.steps[currentStepIdx]
      if (!step) return

      const result = validateStepAnswer(val, step, exercise.technique)
      setAttempts(a => a + 1)
      if (result.isCorrect) {
        setFeedback({ isCorrect: true })
        setCompletedSteps(prev => [...prev, currentStepIdx])

        if (currentStepIdx + 1 < exercise.steps.length) {
          setIsLocked(true)
          setTimeout(() => {
            setCurrentStepIdx(i => i + 1)
            setFeedback({ isCorrect: null })
            setInputValue('')
            setIsLocked(false)
          }, 700)
        } else {
          setIsLocked(true)
          setTimeout(() => onCorrect(xpWithPenalty), 800)
        }
      } else {
        setFeedback({
          isCorrect: false,
          errorExplanation: result.errorExplanation,
          hint: result.hint,
          correctAnswer: step.digit_written,
        })
        onWrong()
      }
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit(e as unknown as React.FormEvent)
  }

  const { operandA, operandB, steps, correctAnswer, technique } = exercise
  const multiplierLabel = getMultiplierLabel(technique, operandB)

  return (
    <div style={styles.root}>
      {/* Problem display */}
      <div style={styles.problemCard}>
        <div style={styles.problemRow}>
          <span style={styles.operandA}>{operandA}</span>
          <span style={styles.times}>×</span>
          <span style={styles.operandB}>{multiplierLabel || operandB}</span>
        </div>
        <div style={styles.problemLine} />
        <div style={styles.questionMark}>?</div>
      </div>

      {/* Guided: show steps */}
      {(mode === 'guided' || mode === 'fill_step') && (
        <div style={styles.stepsContainer}>
          <div style={styles.stepsLabel}>
            {mode === 'guided' ? `Posição ${currentStepIdx + 1} de ${steps.length}` : 'Preencha o passo'}
          </div>
          <div style={styles.stepsList}>
            {steps.map((step, idx) => {
              const isActive = mode === 'guided'
                ? idx === currentStepIdx
                : idx === (exercise.stepToFill ?? 0)
              const isDone = completedSteps.includes(idx)
              const isHidden = mode === 'guided' && idx > currentStepIdx

              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: isHidden ? 0.25 : 1, x: 0 }}
                  transition={{ delay: idx * 0.06 }}
                  style={{
                    ...styles.stepRow,
                    ...(isActive ? styles.stepRowActive : {}),
                    ...(isDone ? styles.stepRowDone : {}),
                  }}
                >
                  <span style={styles.stepPos}>pos {step.position}</span>
                  <span style={styles.stepExpl}>
                    {isDone || !isActive
                      ? step.explanation
                      : isActive
                        ? mode === 'fill_step'
                          ? step.explanation.split('→')[0] + '→ ?'
                          : '...'
                        : '—'
                    }
                  </span>
                  {isDone && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      style={styles.stepDoneIcon}
                    >
                      {step.digit_written}
                    </motion.span>
                  )}
                  {isActive && !isDone && (
                    <span style={styles.stepActiveIndicator}>◀</span>
                  )}
                </motion.div>
              )
            })}
          </div>
        </div>
      )}

      {/* Carry info */}
      {exercise.carryPositions.length > 0 && mode !== 'speed' && (
        <div style={styles.carryInfo}>
          <span style={styles.carryLabel}>carry nas posições:</span>
          {exercise.carryPositions.map(p => (
            <span key={p} style={styles.carryBadge}>{p}</span>
          ))}
        </div>
      )}

      {/* Input form */}
      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.inputRow}>
          <motion.input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            value={inputValue}
            onChange={e => {
              setInputValue(e.target.value)
              setFeedback({ isCorrect: null })
            }}
            onKeyDown={handleKeyDown}
            disabled={isLocked}
            placeholder={mode === 'full_answer' || mode === 'speed'
              ? `${operandA} × ${operandB} =`
              : `dígito na posição ${mode === 'fill_step'
                  ? exercise.steps[exercise.stepToFill ?? 0]?.position ?? 0
                  : exercise.steps[currentStepIdx]?.position ?? 0
                }`
            }
            style={{
              ...styles.input,
              ...(feedback.isCorrect === true ? styles.inputCorrect : {}),
              ...(feedback.isCorrect === false ? styles.inputError : {}),
            }}
            animate={feedback.isCorrect === false ? { x: [0, -6, 6, -4, 4, 0] } : {}}
            transition={{ duration: 0.3 }}
            autoComplete="off"
          />
          <motion.button
            type="submit"
            disabled={isLocked}
            style={styles.submitBtn}
            whileTap={{ scale: 0.95 }}
            whileHover={{ boxShadow: '0 0 20px rgba(124,58,237,0.5)' }}
          >
            ✓
          </motion.button>
        </div>
      </form>

      {/* Feedback */}
      <StepFeedback
        isCorrect={feedback.isCorrect}
        errorExplanation={feedback.errorExplanation}
        hint={feedback.hint}
        correctAnswer={feedback.correctAnswer}
      />

      {/* Full answer result display */}
      {(mode === 'full_answer' || mode === 'speed') && feedback.isCorrect === false && attempts >= 2 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={styles.showAnswer}
        >
          Resposta: <strong style={{ fontFamily: '"DM Mono", monospace' }}>{correctAnswer}</strong>
        </motion.div>
      )}
    </div>
  )
}

function getMultiplierLabel(technique: string, _operandB: number): string | null {
  const map: Record<string, string> = {
    x11: '11', x12: '12', x6: '6', x7: '7',
    x5: '5', x9: '9', x8: '8', x4: '4', x3: '3',
  }
  return map[technique] ?? null
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    maxWidth: 520,
    width: '100%',
  },
  problemCard: {
    background: '#1A1A26',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: '24px 32px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 4,
  },
  problemRow: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 12,
  },
  operandA: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 48,
    fontWeight: 500,
    color: '#F8F8FF',
    letterSpacing: '-1px',
  },
  times: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 32,
    color: '#6B7280',
    fontWeight: 400,
  },
  operandB: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 48,
    fontWeight: 500,
    color: '#7C3AED',
    letterSpacing: '-1px',
  },
  problemLine: {
    width: '100%',
    height: 1,
    background: 'rgba(255,255,255,0.12)',
    marginTop: 4,
  },
  questionMark: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 40,
    fontWeight: 500,
    color: '#4B5563',
    letterSpacing: '-1px',
  },
  stepsContainer: {
    background: 'rgba(255,255,255,0.03)',
    border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: 12,
    padding: '14px 16px',
  },
  stepsLabel: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 12,
    color: '#9CA3AF',
    letterSpacing: '0.1em',
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  stepsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  stepRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '6px 8px',
    borderRadius: 8,
    transition: 'background 0.2s',
  },
  stepRowActive: {
    background: 'rgba(124,58,237,0.1)',
    border: '1px solid rgba(124,58,237,0.2)',
  },
  stepRowDone: {
    background: 'rgba(16,185,129,0.06)',
  },
  stepPos: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 12,
    color: '#9CA3AF',
    minWidth: 36,
    flexShrink: 0,
  },
  stepExpl: {
    flex: 1,
    fontSize: 13,
    color: '#D1D5DB',
    lineHeight: 1.4,
  },
  stepDoneIcon: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 14,
    fontWeight: 500,
    color: '#10B981',
    minWidth: 20,
    textAlign: 'center',
  } as React.CSSProperties,
  stepActiveIndicator: {
    fontSize: 12,
    color: '#A78BFA',
    flexShrink: 0,
  },
  carryInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  carryLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    fontFamily: '"DM Mono", monospace',
  },
  carryBadge: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 12,
    color: '#F59E0B',
    background: 'rgba(245,158,11,0.12)',
    border: '1px solid rgba(245,158,11,0.2)',
    borderRadius: 4,
    padding: '1px 6px',
  },
  form: { display: 'flex', flexDirection: 'column', gap: 8 },
  inputRow: {
    display: 'flex',
    gap: 8,
  },
  input: {
    flex: 1,
    background: '#0D0D16',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: 10,
    color: '#F8F8FF',
    fontFamily: '"DM Mono", monospace',
    fontSize: 20,
    padding: '12px 16px',
    outline: 'none',
    transition: 'border-color 0.15s, box-shadow 0.15s',
  },
  inputCorrect: {
    borderColor: '#10B981',
    boxShadow: '0 0 12px rgba(16,185,129,0.3)',
  },
  inputError: {
    borderColor: '#EF4444',
    boxShadow: '0 0 12px rgba(239,68,68,0.3)',
  },
  submitBtn: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    border: 'none',
    borderRadius: 10,
    color: '#F8F8FF',
    fontSize: 20,
    fontWeight: 700,
    width: 52,
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  showAnswer: {
    fontSize: 14,
    color: '#D1D5DB',
    textAlign: 'center',
    padding: '8px 0',
  },
}
