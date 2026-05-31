// ============================================================
// CalcMaster — ReviewPage (Spaced Repetition)
// Exercícios de revisão baseados no algoritmo SM-2
// ============================================================

import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'
import { useSpacedRepetition } from '@/hooks/useSpacedRepetition'
import { useStreak } from '@/hooks/useStreak'
import { useIsMobile } from '@/hooks/useIsMobile'
import { generateExercise } from '@/lib/exercise-generator'
import { validateFullAnswer } from '@/lib/validators'
import { updateSpacedRepetition, postponeReview } from '@/lib/spaced-rep'
import { awardXP } from '@/lib/gamification'
import type { GeneratedExercise, ExerciseConfig, Technique } from '@/types/exercise.types'
import AppShell from '@/components/layout/AppShell'
import XPFloatAnimation from '@/components/gamification/XPFloatAnimation'

type ReviewPhase = 'loading' | 'empty' | 'answering' | 'feedback' | 'complete'

interface ReviewItem {
  moduleId: string
  technique: Technique
}

export default function ReviewPage() {
  const { user } = useAuth()
  const { dueReviews, isLoading } = useSpacedRepetition(user?.id)
  const streak = useStreak(user?.id)
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)
  const navigate = useNavigate()

  const [phase, setPhase] = useState<ReviewPhase>('loading')
  const [items, setItems] = useState<ReviewItem[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [exercise, setExercise] = useState<GeneratedExercise | null>(null)
  const [inputValue, setInputValue] = useState('')
  const [lastResult, setLastResult] = useState<{ isCorrect: boolean; correct: number } | null>(null)
  const [sessionCorrect, setSessionCorrect] = useState(0)
  const [sessionTotal, setSessionTotal] = useState(0)
  const [showXP, setShowXP] = useState(false)
  const [lastXP, setLastXP] = useState(0)

  // Resolve dueReviews → ReviewItems. A técnica já vem do hook
  // (filtrado por módulo publicado), então não precisamos buscar
  // de novo nem usar fallback que mascararia dados ruins.
  // Roda só uma vez por mount (após carregar): dispatches de
  // 'calcmaster:refresh' durante a sessão não devem reiniciar items.
  useEffect(() => {
    if (isLoading) return
    if (dueReviews.length === 0) { setPhase('empty'); return }

    const resolved: ReviewItem[] = dueReviews.map(r => ({
      moduleId: r.moduleId,
      technique: r.technique as Technique,
    }))
    setItems(resolved)
    loadExercise(resolved, 0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading])

  const loadExercise = (reviewItems: ReviewItem[], idx: number) => {
    if (idx >= reviewItems.length) {
      setPhase('complete')
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('calcmaster:refresh'))
      }
      return
    }
    const item = reviewItems[idx]
    const config: ExerciseConfig = {
      technique: item.technique,
      difficulty: 2,
      requiresCarry: 'mixed',
      digitCount: 2,
    }
    try {
      const ex = generateExercise(config, 'full_answer')
      setExercise(ex)
      setPhase('answering')
      setInputValue('')
      setLastResult(null)
    } catch (err) {
      // Não foi possível gerar exercício para este módulo —
      // adia 7 dias para que não fique reaparecendo no alerta.
      console.warn('[ReviewPage] generateExercise failed for', item.moduleId, err)
      if (user) postponeReview(user.id, item.moduleId, 7)
      loadExercise(reviewItems, idx + 1)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!exercise || !user) return
    const val = parseInt(inputValue.trim(), 10)
    if (isNaN(val)) return

    const result = validateFullAnswer(val, exercise.correctAnswer, exercise.operandA, exercise.operandB, exercise.technique)
    setLastResult({ isCorrect: result.isCorrect, correct: result.correctAnswer })
    setSessionTotal(t => t + 1)
    if (result.isCorrect) setSessionCorrect(c => c + 1)
    setPhase('feedback')

    const accuracy = result.isCorrect ? 90 : 30
    const moduleId = items[currentIdx]?.moduleId

    try {
      if (moduleId) await updateSpacedRepetition(user.id, moduleId, accuracy)
      if (result.isCorrect) {
        const xpEvent = await awardXP(user.id, 'review_complete', exercise.technique)
        setLastXP(xpEvent.amount)
        setShowXP(true)
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('calcmaster:refresh'))
      }
    } catch (err) {
      console.error('[ReviewPage] Erro ao salvar revisão:', err)
    }
  }

  const handleNext = () => {
    const next = currentIdx + 1
    setCurrentIdx(next)
    loadExercise(items, next)
  }

  const accuracy = sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 0

  return (
    <AppShell>
      <div style={styles.root}>
        <div style={{ ...styles.header, padding: isMobile ? (isNarrow ? '14px 12px' : '16px 16px') : '18px 20px', gap: isNarrow ? 10 : 16 }}>
          <button
            onClick={() => navigate('/dashboard')}
            style={{ ...styles.backBtn, fontSize: isMobile ? 15 : 14 }}
          >
            ← Início
          </button>
          <div style={styles.headerCenter}>
            <span style={{ ...styles.headerTitle, fontSize: isMobile ? 18 : 17 }}>↺ Revisão Espaçada</span>
            {items.length > 0 && (
              <span style={{ ...styles.headerSub, fontSize: isMobile ? 12 : 11 }}>{currentIdx + 1} de {items.length}</span>
            )}
          </div>
          <div style={{ ...styles.sessionScore, alignSelf: isNarrow ? 'flex-start' : 'center' }}>
            <span style={styles.scoreGreen}>{sessionCorrect} ✓</span>
            <span style={styles.scoreMuted}>/</span>
            <span style={styles.scoreTotal}>{sessionTotal}</span>
          </div>
        </div>

        {items.length > 0 && (
          <div style={styles.progressTrack}>
            <motion.div
              style={styles.progressFill}
              animate={{ width: `${(currentIdx / items.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        )}

        <div style={{ ...styles.content, padding: isMobile ? (isNarrow ? '20px 12px' : '24px 14px') : '32px 16px' }}>
          <AnimatePresence mode="wait">

            {phase === 'loading' && (
              <motion.div key="loading" style={styles.centerMsg} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div style={styles.loadingDots}>
                  {[0, 1, 2].map(i => (
                    <motion.div key={i} style={styles.dot}
                      animate={{ y: [0, -8, 0] }}
                      transition={{ duration: 0.6, delay: i * 0.15, repeat: Infinity }}
                    />
                  ))}
                </div>
                <span style={styles.loadingText}>Carregando revisões…</span>
              </motion.div>
            )}

            {phase === 'empty' && (
              <motion.div key="empty" style={{ ...styles.emptyCard, padding: isMobile ? '28px 20px' : '40px 36px' }}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
                <div style={styles.emptyIcon}>✓</div>
                <h2 style={styles.emptyTitle}>Tudo em dia!</h2>
                <p style={styles.emptyDesc}>
                  Nenhuma revisão pendente no momento. Continue praticando para gerar próximas revisões.
                </p>
                <button style={styles.primaryBtn} onClick={() => navigate('/skill-tree')}>
                  Ver Mapa →
                </button>
              </motion.div>
            )}

            {phase === 'answering' && exercise && (
              <motion.div key={`answer-${currentIdx}`} style={{ ...styles.exerciseCard, padding: isMobile ? '28px 18px' : '40px 36px' }}
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <div style={styles.techLabel}>{exercise.technique}</div>
                <div style={{ ...styles.problem, gap: isMobile ? 8 : 12 }}>
                  <span style={{ ...styles.probA, fontSize: isMobile ? 44 : 52 }}>{exercise.operandA}</span>
                  <span style={{ ...styles.probTimes, fontSize: isMobile ? 30 : 32 }}>×</span>
                  <span style={{ ...styles.probB, fontSize: isMobile ? 44 : 52 }}>{exercise.operandB}</span>
                </div>
                <div style={styles.probLine} />
                <form onSubmit={handleSubmit} style={styles.form}>
                  <input
                    type="number"
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    placeholder="Resposta"
                    style={{ ...styles.input, fontSize: isMobile ? 22 : 24, padding: isMobile ? '12px 14px' : '14px 16px' }}
                    autoFocus
                    autoComplete="off"
                  />
                  <motion.button type="submit" style={styles.primaryBtn} whileTap={{ scale: 0.96 }}>
                    Confirmar →
                  </motion.button>
                </form>
              </motion.div>
            )}

            {phase === 'feedback' && exercise && lastResult && (
              <motion.div key={`feedback-${currentIdx}`}
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                style={{
                  ...styles.feedbackCard,
                  padding: isMobile ? '30px 20px' : '36px 32px',
                  borderColor: lastResult.isCorrect ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)',
                }}>
                <div style={{
                  ...styles.feedbackIcon,
                  background: lastResult.isCorrect ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                  color: lastResult.isCorrect ? '#10B981' : '#EF4444',
                }}>
                  {lastResult.isCorrect ? '✓' : '✗'}
                </div>
                <div style={styles.feedbackTitle}>{lastResult.isCorrect ? 'Correto!' : 'Incorreto'}</div>
                <div style={styles.feedbackAnswer}>
                  Resposta correta: <strong style={{ fontFamily: '"DM Mono", monospace' }}>{lastResult.correct}</strong>
                </div>
                {!lastResult.isCorrect && (
                  <div style={styles.feedbackHint}>Este exercício voltará para revisão em breve.</div>
                )}
                <button style={styles.primaryBtn} onClick={handleNext}>
                  {currentIdx + 1 >= items.length ? 'Concluir' : 'Próximo →'}
                </button>
              </motion.div>
            )}

            {phase === 'complete' && (
              <motion.div key="complete" style={{ ...styles.completeCard, padding: isMobile ? '30px 20px' : '40px 36px' }}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <div style={styles.completeStar}>★</div>
                <h2 style={styles.completeTitle}>Revisão Concluída!</h2>
                <div style={{ ...styles.completeStats, flexWrap: isMobile ? 'wrap' : 'nowrap', justifyContent: 'center', rowGap: 12 }}>
                  <div style={styles.completeStat}>
                    <span style={styles.completeStatVal}>{sessionCorrect}</span>
                    <span style={styles.completeStatKey}>corretas</span>
                  </div>
                  <div style={styles.completeStat}>
                    <span style={{ ...styles.completeStatVal, color: '#10B981' }}>{accuracy}%</span>
                    <span style={styles.completeStatKey}>precisão</span>
                  </div>
                  <div style={styles.completeStat}>
                    <span style={{ ...styles.completeStatVal, color: '#7C3AED' }}>{sessionCorrect * 6}</span>
                    <span style={styles.completeStatKey}>XP</span>
                  </div>
                </div>
                <div style={{ ...styles.completeActions, flexDirection: isNarrow ? 'column' : 'row' }}>
                  <button style={styles.primaryBtn} onClick={() => navigate('/dashboard')}>Início</button>
                  <button style={styles.secondaryBtn} onClick={() => navigate('/skill-tree')}>Mapa</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {showXP && (
          <XPFloatAnimation
            amount={lastXP}
            multiplier={streak.multiplier > 1 ? streak.multiplier : undefined}
            onComplete={() => setShowXP(false)}
          />
        )}
      </div>
    </AppShell>
  )
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: '100dvh', background: '#0A0A0F', color: '#F8F8FF',
    fontFamily: '"Outfit", system-ui, sans-serif', display: 'flex', flexDirection: 'column',
  },
  header: {
    display: 'flex', alignItems: 'center', gap: 16,
    padding: '18px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', background: '#0D0D16',
  },
  backBtn: {
    background: 'none', border: 'none', color: '#9CA3AF',
    fontSize: 14, cursor: 'pointer', fontFamily: 'inherit',
  },
  headerCenter: { flex: 1, display: 'flex', flexDirection: 'column', gap: 2 },
  headerTitle: {
    fontFamily: '"Syne", system-ui, sans-serif', fontSize: 17, fontWeight: 700, color: '#F8F8FF',
  },
  headerSub: { fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#9CA3AF' },
  sessionScore: { display: 'flex', alignItems: 'center', gap: 4 },
  scoreGreen: { fontFamily: '"DM Mono", monospace', fontSize: 15, color: '#10B981' },
  scoreMuted: { color: '#6B7280', fontSize: 13 },
  scoreTotal: { fontFamily: '"DM Mono", monospace', fontSize: 15, color: '#9CA3AF' },
  progressTrack: { height: 3, background: 'rgba(255,255,255,0.06)' },
  progressFill: { height: '100%', background: 'linear-gradient(90deg, #7C3AED, #A855F7)' },
  content: {
    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px',
  },
  centerMsg: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 },
  loadingDots: { display: 'flex', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: '50%', background: '#7C3AED' },
  loadingText: { fontSize: 15, color: '#9CA3AF' },
  emptyCard: {
    background: '#12121A', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 20,
    padding: '40px 36px', maxWidth: 380, width: '100%',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16,
  },
  emptyIcon: { fontSize: 48, color: '#10B981', lineHeight: 1 },
  emptyTitle: {
    fontFamily: '"Syne", system-ui, sans-serif', fontSize: 26, fontWeight: 700, color: '#F8F8FF', margin: 0,
  },
  emptyDesc: { fontSize: 15, color: '#D1D5DB', textAlign: 'center', lineHeight: 1.65, margin: 0 },
  exerciseCard: {
    background: '#12121A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20,
    padding: '40px 36px', maxWidth: 400, width: '100%',
    display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'flex-end',
  },
  techLabel: {
    alignSelf: 'flex-start', fontFamily: '"DM Mono", monospace', fontSize: 13, color: '#A78BFA',
    letterSpacing: '0.1em', background: 'rgba(124,58,237,0.1)',
    border: '1px solid rgba(124,58,237,0.2)', borderRadius: 6, padding: '2px 8px',
  },
  problem: { display: 'flex', alignItems: 'baseline', gap: 12, alignSelf: 'flex-end' },
  probA: {
    fontFamily: '"DM Mono", monospace', fontSize: 52, fontWeight: 500, color: '#F8F8FF', letterSpacing: '-1px',
  },
  probTimes: { fontFamily: '"Syne", system-ui, sans-serif', fontSize: 32, color: '#4B5563' },
  probB: {
    fontFamily: '"DM Mono", monospace', fontSize: 52, fontWeight: 500, color: '#7C3AED', letterSpacing: '-1px',
  },
  probLine: { width: '100%', height: 1, background: 'rgba(255,255,255,0.1)' },
  form: { width: '100%', display: 'flex', flexDirection: 'column', gap: 12 },
  input: {
    width: '100%', background: '#0D0D16', border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: 10, color: '#F8F8FF', fontFamily: '"DM Mono", monospace',
    fontSize: 24, padding: '14px 16px', outline: 'none', textAlign: 'right', boxSizing: 'border-box',
  } as React.CSSProperties,
  primaryBtn: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)', color: '#F8F8FF',
    border: 'none', borderRadius: 10, padding: '12px 24px', fontSize: 15, fontWeight: 600,
    fontFamily: '"Outfit", system-ui, sans-serif', cursor: 'pointer', width: '100%',
  },
  feedbackCard: {
    background: '#12121A', border: '1px solid', borderRadius: 20, padding: '36px 32px',
    maxWidth: 380, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16,
  },
  feedbackIcon: {
    width: 56, height: 56, borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700,
  },
  feedbackTitle: {
    fontFamily: '"Syne", system-ui, sans-serif', fontSize: 22, fontWeight: 700, color: '#F8F8FF',
  },
  feedbackAnswer: { fontSize: 16, color: '#D1D5DB' },
  feedbackHint: { fontSize: 14, color: '#9CA3AF', fontStyle: 'italic' },
  completeCard: {
    background: '#12121A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20,
    padding: '40px 36px', maxWidth: 380, width: '100%',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
  },
  completeStar: {
    fontSize: 52, color: '#F59E0B', textShadow: '0 0 20px rgba(245,158,11,0.6)', lineHeight: 1,
  },
  completeTitle: {
    fontFamily: '"Syne", system-ui, sans-serif', fontSize: 26, fontWeight: 700, color: '#F8F8FF', margin: 0,
  },
  completeStats: { display: 'flex', gap: 24 },
  completeStat: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 },
  completeStatVal: {
    fontFamily: '"DM Mono", monospace', fontSize: 24, fontWeight: 500, color: '#F8F8FF',
  },
  completeStatKey: { fontSize: 13, color: '#9CA3AF' },
  completeActions: { display: 'flex', gap: 10, width: '100%' },
  secondaryBtn: {
    flex: 1, background: 'rgba(255,255,255,0.05)', color: '#9CA3AF',
    border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10,
    padding: '12px 24px', fontSize: 14, cursor: 'pointer', fontFamily: '"Outfit", system-ui, sans-serif',
  },
}
