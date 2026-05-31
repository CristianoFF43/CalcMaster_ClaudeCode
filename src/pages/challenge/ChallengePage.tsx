// ============================================================
// CalcMaster — ChallengePage (Speed Challenge)
// Séries cronometradas — máximo de respostas corretas em 90s
// ============================================================

import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'
import { useStreak } from '@/hooks/useStreak'
import { useIsMobile } from '@/hooks/useIsMobile'
import { generateSession } from '@/lib/exercise-generator'
import { awardXP, checkAndUnlockAchievements } from '@/lib/gamification'
import { validateFullAnswer } from '@/lib/validators'
import { CURRICULUM } from '@/constants/curriculum'
import type { Technique, GeneratedExercise, ExerciseConfig } from '@/types/exercise.types'
import AppShell from '@/components/layout/AppShell'

const CHALLENGE_SECONDS = 90

export default function ChallengePage() {
  const { moduleId } = useParams<{ moduleId: string }>()
  const { user } = useAuth()
  const streak = useStreak(user?.id)
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)
  const navigate = useNavigate()

  const module = CURRICULUM.find(m => m.technique === moduleId)
    ?? (() => {
      const idx = Number(moduleId)
      return Number.isInteger(idx) ? CURRICULUM[idx] : undefined
    })()

  const [phase, setPhase] = useState<'ready' | 'running' | 'done'>('ready')
  const [timeLeft, setTimeLeft] = useState(CHALLENGE_SECONDS)
  const [exercises, setExercises] = useState<GeneratedExercise[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [inputValue, setInputValue] = useState('')
  const [correct, setCorrect] = useState(0)
  const [wrong, setWrong] = useState(0)
  const [flashColor, setFlashColor] = useState<'green' | 'red' | null>(null)
  const [totalXP, setTotalXP] = useState(0)
  const [sessionSaved, setSessionSaved] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const config: ExerciseConfig = {
    technique: (module?.technique ?? 'x11') as Technique,
    difficulty: 3,
    requiresCarry: 'mixed',
    digitCount: 2,
  }

  const generateBatch = useCallback(() => {
    try {
      return generateSession(config, 30, 'speed')
    } catch {
      return []
    }
  }, [module])

  const startChallenge = () => {
    setExercises(generateBatch())
    setCurrentIdx(0)
    setCorrect(0)
    setWrong(0)
    setTotalXP(0)
    setSessionSaved(false)
    setTimeLeft(CHALLENGE_SECONDS)
    setPhase('running')
  }

  useEffect(() => {
    if (phase !== 'running') return
    inputRef.current?.focus()

    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current!)
          setPhase('done')
          return 0
        }
        return t - 1
      })
    }, 1000)

    return () => clearInterval(timerRef.current!)
  }, [phase])

  useEffect(() => {
    if (phase !== 'done' || sessionSaved || !user?.id) return

    // Evita premiar sessao vazia sem ao menos uma tentativa.
    if (correct + wrong <= 0) {
      setSessionSaved(true)
      return
    }

    const bestKey = `cm_speed_best_${user.id}_${module?.technique ?? moduleId ?? 'unknown'}`
    const previousBestRaw = window.localStorage.getItem(bestKey)
    const previousBest = Number(previousBestRaw ?? 0)
    const isPersonalBest = Number.isFinite(previousBest)
      ? correct > previousBest
      : true

    if (isPersonalBest) {
      window.localStorage.setItem(bestKey, String(correct))
    }

    let cancelled = false
    ;(async () => {
      try {
        await awardXP(
          user.id,
          'speed_challenge',
          undefined,
          isPersonalBest ? 'speed_personal_best' : undefined
        )
        await checkAndUnlockAchievements(user.id)
      } catch (err) {
        console.error('[ChallengePage] failed to persist speed challenge XP:', err)
      } finally {
        if (!cancelled) setSessionSaved(true)
      }
    })()

    return () => { cancelled = true }
  }, [phase, sessionSaved, user?.id, module?.technique, moduleId, correct, wrong])

  const handleAnswer = useCallback(() => {
    if (phase !== 'running') return
    const val = parseInt(inputValue.trim(), 10)
    if (isNaN(val)) return

    const ex = exercises[currentIdx]
    if (!ex) return

    const result = validateFullAnswer(val, ex.correctAnswer, ex.operandA, ex.operandB, ex.technique)
    if (result.isCorrect) {
      const xp = Math.round(8 * streak.multiplier)
      setCorrect(c => c + 1)
      setTotalXP(t => t + xp)
      setFlashColor('green')
    } else {
      setWrong(w => w + 1)
      setFlashColor('red')
    }

    setInputValue('')
    setCurrentIdx(i => {
      const next = i + 1
      if (next >= exercises.length) {
        setExercises(generateBatch())
        return 0
      }
      return next
    })

    setTimeout(() => setFlashColor(null), 200)
    inputRef.current?.focus()
  }, [phase, inputValue, exercises, currentIdx, streak.multiplier, generateBatch])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleAnswer()
  }

  const exercise = exercises[currentIdx]
  const accuracy = correct + wrong > 0 ? Math.round((correct / (correct + wrong)) * 100) : 0
  const timerPercent = (timeLeft / CHALLENGE_SECONDS) * 100
  const timerColor = timeLeft <= 15 ? '#EF4444' : timeLeft <= 30 ? '#F59E0B' : '#7C3AED'

  if (!module) return (
    <AppShell>
      <div style={{ padding: 32, color: '#EF4444' }}>Módulo não encontrado.</div>
    </AppShell>
  )

  return (
    <AppShell>
      <div style={styles.root}>
        <div style={{ ...styles.header, padding: isMobile ? (isNarrow ? '14px 12px' : '16px 16px') : '20px 32px', gap: isNarrow ? 10 : 16 }}>
          <button onClick={() => navigate(-1)} style={styles.backBtn}>← Voltar</button>
          <div style={{ ...styles.headerTitle, fontSize: isMobile ? (isNarrow ? 15 : 16) : 17 }}>
            <span style={styles.lightning}>⚡</span>
            <span>{isNarrow ? 'Challenge — ' : 'Speed Challenge — '}{module.title}</span>
          </div>
        </div>

        <div style={{ ...styles.content, padding: isMobile ? (isNarrow ? '20px 12px' : '24px 14px') : '32px 16px' }}>
          <AnimatePresence mode="wait">

            {/* Ready */}
            {phase === 'ready' && (
              <motion.div
                key="ready"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{ ...styles.readyCard, padding: isMobile ? '28px 20px' : '40px 36px' }}
              >
                <div style={styles.readyIcon}>⚡</div>
                <h2 style={styles.readyTitle}>Speed Challenge</h2>
                <p style={styles.readyDesc}>
                  {CHALLENGE_SECONDS} segundos. Responda o máximo de questões corretas que conseguir.
                  Só a resposta final — sem passos.
                </p>
                <div style={{ ...styles.readyStats, gap: isMobile ? 14 : 24, flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
                  <div style={styles.readyStat}>
                    <span style={styles.readyStatValue}>{CHALLENGE_SECONDS}s</span>
                    <span style={styles.readyStatLabel}>duração</span>
                  </div>
                  <div style={styles.readyStat}>
                    <span style={styles.readyStatValue}>∞</span>
                    <span style={styles.readyStatLabel}>questões</span>
                  </div>
                  <div style={styles.readyStat}>
                    <span style={styles.readyStatValue}>{streak.multiplier}×</span>
                    <span style={styles.readyStatLabel}>multiplicador</span>
                  </div>
                </div>
                <motion.button
                  style={styles.startBtn}
                  onClick={startChallenge}
                  whileHover={{ boxShadow: '0 0 28px rgba(124,58,237,0.6)' }}
                  whileTap={{ scale: 0.96 }}
                >
                  Iniciar ⚡
                </motion.button>
              </motion.div>
            )}

            {/* Running */}
            {phase === 'running' && exercise && (
              <motion.div
                key="running"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={styles.runningWrap}
              >
                {/* Timer */}
                <div style={styles.timerSection}>
                  <div style={styles.timerBar}>
                    <motion.div
                      style={{ ...styles.timerFill, background: timerColor }}
                      animate={{ width: `${timerPercent}%` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                  <div style={{ ...styles.timerNum, color: timerColor }}>
                    {timeLeft}s
                  </div>
                </div>

                {/* Live score */}
                <div style={{ ...styles.liveScore, flexWrap: isNarrow ? 'wrap' : 'nowrap', justifyContent: 'center', rowGap: 6 }}>
                  <span style={styles.correctCount}>{correct} ✓</span>
                  <span style={styles.wrongCount}>{wrong} ✗</span>
                  <span style={styles.xpCount}>{totalXP} XP</span>
                </div>

                {/* Problem */}
                <motion.div
                  key={currentIdx}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.15 }}
                  style={{
                    ...styles.problemCard,
                    padding: isMobile ? '24px 16px' : '32px 36px',
                    gap: isMobile ? 8 : 12,
                    borderColor: flashColor === 'green'
                      ? 'rgba(16,185,129,0.5)'
                      : flashColor === 'red'
                        ? 'rgba(239,68,68,0.5)'
                        : 'rgba(255,255,255,0.1)',
                    boxShadow: flashColor === 'green'
                      ? '0 0 20px rgba(16,185,129,0.2)'
                      : flashColor === 'red'
                        ? '0 0 20px rgba(239,68,68,0.2)'
                        : 'none',
                  }}
                >
                  <span style={{ ...styles.probA, fontSize: isMobile ? 42 : 52 }}>{exercise.operandA}</span>
                  <span style={{ ...styles.probTimes, fontSize: isMobile ? 30 : 36 }}>×</span>
                  <span style={{ ...styles.probB, fontSize: isMobile ? 42 : 52 }}>{exercise.operandB}</span>
                  <span style={{ ...styles.probEq, fontSize: isMobile ? 30 : 36 }}>=</span>
                  <input
                    ref={inputRef}
                    type="number"
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    style={{ ...styles.speedInput, width: isMobile ? 96 : 120, fontSize: isMobile ? 40 : 48 }}
                    autoComplete="off"
                    placeholder="?"
                  />
                </motion.div>

                <button style={{ ...styles.answerBtn, width: isMobile ? '100%' : 'auto', maxWidth: 320 }} onClick={handleAnswer}>
                  ✓ Confirmar
                </button>
              </motion.div>
            )}

            {/* Done */}
            {phase === 'done' && (
              <motion.div
                key="done"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ ...styles.doneCard, padding: isMobile ? '30px 20px' : '40px 36px' }}
              >
                <div style={styles.doneTitle}>Tempo esgotado!</div>
                <div style={styles.doneStat}>
                  <span style={styles.doneStatBig}>{correct}</span>
                  <span style={styles.doneStatLabel}>respostas corretas</span>
                </div>
                <div style={{ ...styles.doneGrid, flexWrap: isMobile ? 'wrap' : 'nowrap', rowGap: 10 }}>
                  <div style={styles.doneGridItem}>
                    <span style={styles.doneGridVal}>{accuracy}%</span>
                    <span style={styles.doneGridKey}>precisão</span>
                  </div>
                  <div style={styles.doneGridItem}>
                    <span style={styles.doneGridVal}>{wrong}</span>
                    <span style={styles.doneGridKey}>erros</span>
                  </div>
                  <div style={styles.doneGridItem}>
                    <span style={{ ...styles.doneGridVal, color: '#7C3AED' }}>{totalXP}</span>
                    <span style={styles.doneGridKey}>XP ganho</span>
                  </div>
                </div>
                <div style={{ ...styles.doneActions, flexDirection: isNarrow ? 'column' : 'row', width: isNarrow ? '100%' : 'auto' }}>
                  <motion.button
                    style={styles.startBtn}
                    onClick={startChallenge}
                    whileTap={{ scale: 0.97 }}
                  >
                    Tentar Novamente
                  </motion.button>
                  <button style={styles.backToMapBtn} onClick={() => navigate('/skill-tree')}>
                    Mapa
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </AppShell>
  )
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: '100dvh',
    background: '#0A0A0F',
    color: '#F8F8FF',
    fontFamily: '"Outfit", system-ui, sans-serif',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: '20px 32px',
    borderBottom: '1px solid rgba(255,255,255,0.06)',
    background: '#0D0D16',
  },
  backBtn: {
    background: 'none', border: 'none', color: '#9CA3AF',
    fontSize: 15, cursor: 'pointer', fontFamily: 'inherit',
  },
  headerTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 17, fontWeight: 700, color: '#F8F8FF',
    display: 'flex', alignItems: 'center', gap: 8,
  },
  lightning: { fontSize: 18 },
  content: {
    flex: 1, display: 'flex', alignItems: 'center',
    justifyContent: 'center', padding: '32px 16px',
  },
  // Ready
  readyCard: {
    background: '#12121A', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 20, padding: '40px 36px', maxWidth: 440, width: '100%',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
  },
  readyIcon: { fontSize: 52, lineHeight: 1 },
  readyTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 28, fontWeight: 700, color: '#F8F8FF', margin: 0,
  },
  readyDesc: {
    fontSize: 15, color: '#D1D5DB', textAlign: 'center', lineHeight: 1.65, margin: 0,
  },
  readyStats: {
    display: 'flex', gap: 24, width: '100%', justifyContent: 'center',
  },
  readyStat: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
  },
  readyStatValue: {
    fontFamily: '"DM Mono", monospace', fontSize: 24, fontWeight: 500, color: '#F8F8FF',
  },
  readyStatLabel: {
    fontSize: 13, color: '#9CA3AF',
  },
  startBtn: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF', border: 'none', borderRadius: 10,
    padding: '14px 36px', fontSize: 16, fontWeight: 700,
    fontFamily: '"Syne", system-ui, sans-serif', cursor: 'pointer',
    letterSpacing: '0.02em',
  },
  // Running
  runningWrap: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    gap: 24, maxWidth: 480, width: '100%',
  },
  timerSection: {
    width: '100%', display: 'flex', alignItems: 'center', gap: 12,
  },
  timerBar: {
    flex: 1, height: 6, background: 'rgba(255,255,255,0.08)',
    borderRadius: 3, overflow: 'hidden',
  },
  timerFill: {
    height: '100%', borderRadius: 3,
    boxShadow: '0 0 8px currentColor',
  },
  timerNum: {
    fontFamily: '"DM Mono", monospace', fontSize: 20, fontWeight: 500,
    minWidth: 40, textAlign: 'right',
  },
  liveScore: {
    display: 'flex', gap: 16, alignItems: 'center',
  },
  correctCount: {
    fontFamily: '"DM Mono", monospace', fontSize: 16,
    color: '#10B981', fontWeight: 500,
  },
  wrongCount: {
    fontFamily: '"DM Mono", monospace', fontSize: 16,
    color: '#EF4444', fontWeight: 500,
  },
  xpCount: {
    fontFamily: '"DM Mono", monospace', fontSize: 15, color: '#A78BFA',
  },
  problemCard: {
    background: '#12121A', border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 20, padding: '32px 36px',
    display: 'flex', alignItems: 'baseline', gap: 12,
    width: '100%', justifyContent: 'center',
    transition: 'border-color 0.15s, box-shadow 0.15s',
  },
  probA: {
    fontFamily: '"DM Mono", monospace', fontSize: 52, fontWeight: 500,
    color: '#F8F8FF', letterSpacing: '-1px',
  },
  probTimes: {
    fontFamily: '"Syne", system-ui, sans-serif', fontSize: 36, color: '#4B5563',
  },
  probB: {
    fontFamily: '"DM Mono", monospace', fontSize: 52, fontWeight: 500,
    color: '#7C3AED', letterSpacing: '-1px',
  },
  probEq: {
    fontFamily: '"DM Mono", monospace', fontSize: 36, color: '#6B7280',
  },
  speedInput: {
    width: 120, background: 'transparent', border: 'none',
    borderBottom: '2px solid rgba(124,58,237,0.5)',
    color: '#F8F8FF', fontFamily: '"DM Mono", monospace',
    fontSize: 48, fontWeight: 500, letterSpacing: '-1px',
    outline: 'none', textAlign: 'center', padding: '0 4px',
    WebkitAppearance: 'none',
  },
  answerBtn: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF', border: 'none', borderRadius: 10,
    padding: '12px 32px', fontSize: 15, fontWeight: 600,
    fontFamily: '"Outfit", system-ui, sans-serif', cursor: 'pointer',
  },
  // Done
  doneCard: {
    background: '#12121A', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 20, padding: '40px 36px', maxWidth: 400, width: '100%',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
  },
  doneTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 22, fontWeight: 700, color: '#F8F8FF',
  },
  doneStat: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
  },
  doneStatBig: {
    fontFamily: '"DM Mono", monospace', fontSize: 56,
    fontWeight: 500, color: '#10B981',
  },
  doneStatLabel: { fontSize: 14, color: '#9CA3AF' },
  doneGrid: {
    display: 'flex', gap: 24, width: '100%', justifyContent: 'center',
  },
  doneGridItem: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
  },
  doneGridVal: {
    fontFamily: '"DM Mono", monospace', fontSize: 22, fontWeight: 500, color: '#F8F8FF',
  },
  doneGridKey: { fontSize: 13, color: '#9CA3AF' },
  doneActions: { display: 'flex', gap: 10 },
  backToMapBtn: {
    background: 'rgba(255,255,255,0.05)', color: '#9CA3AF',
    border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10,
    padding: '12px 24px', fontSize: 14, cursor: 'pointer',
    fontFamily: '"Outfit", system-ui, sans-serif',
  },
}
