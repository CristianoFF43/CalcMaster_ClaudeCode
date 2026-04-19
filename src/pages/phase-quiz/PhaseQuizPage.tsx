// ============================================================
// CalcMaster — PhaseQuizPage
// Simulado F1/F2/F3: 15 questões, 5 minutos, até 3 tentativas
// XP = accuracy% + bônus de tempo (máx 120 XP)
// ============================================================

import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'
import { useIsMobile } from '@/hooks/useIsMobile'
import { supabase } from '@/lib/supabase'
import { generateExercise } from '@/lib/exercise-generator'
import { checkAndUnlockAchievements } from '@/lib/gamification'
import XPFloatAnimation from '@/components/gamification/XPFloatAnimation'
import AppShell from '@/components/layout/AppShell'

// ─── Tipos ──────────────────────────────────────────────────

type QuizScreen = 'loading' | 'intro' | 'question' | 'results'

type CalcQuestion = {
  kind: 'calc'
  label: string
  answer: number
  technique: string
}

type PickQuestion = {
  kind: 'pick'
  prompt: string
  options: string[]
  correctIndex: number
}

type QuizQuestion = CalcQuestion | PickQuestion

interface AttemptRecord {
  score: number
  accuracy: number
  timeUsed: number
  date: string
}

interface AttemptsData {
  attempts: AttemptRecord[]
  bestScore: number
}

const QUIZ_SECONDS = 300
const MAX_ATTEMPTS = 3
const TOTAL_QUESTIONS = 15

// ─── Helpers ────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function makePick(prompt: string, correct: string, distractors: string[]): PickQuestion {
  const opts = shuffle([correct, ...distractors.slice(0, 3)])
  return { kind: 'pick', prompt, options: opts, correctIndex: opts.indexOf(correct) }
}

function buildQuestionsF1(): QuizQuestion[] {
  const qs: QuizQuestion[] = []

  // x11 — 3 geradas dinamicamente
  for (let i = 0; i < 3; i++) {
    try {
      const ex = generateExercise(
        { technique: 'x11', difficulty: 2, requiresCarry: 'mixed', digitCount: 2 },
        'full_answer'
      )
      qs.push({ kind: 'calc', label: `${ex.operandA} × 11 =`, answer: ex.correctAnswer, technique: 'x11' })
    } catch { /* ignora se geração falhar */ }
  }

  // x12 — 3 geradas dinamicamente
  for (let i = 0; i < 3; i++) {
    try {
      const ex = generateExercise(
        { technique: 'x12', difficulty: 2, requiresCarry: 'mixed', digitCount: 2 },
        'full_answer'
      )
      qs.push({ kind: 'calc', label: `${ex.operandA} × 12 =`, answer: ex.correctAnswer, technique: 'x12' })
    } catch { /* ignora se geração falhar */ }
  }

  // nikhilam_complement — 3 de pool fixo
  const nikPool: CalcQuestion[] = shuffle([
    { kind: 'calc', label: 'Complemento de 97 (base 100) =', answer: 3, technique: 'nikhilam_complement' },
    { kind: 'calc', label: 'Complemento de 93 (base 100) =', answer: 7, technique: 'nikhilam_complement' },
    { kind: 'calc', label: 'Complemento de 8 (base 10) =', answer: 2, technique: 'nikhilam_complement' },
    { kind: 'calc', label: 'Complemento de 6 (base 10) =', answer: 4, technique: 'nikhilam_complement' },
    { kind: 'calc', label: 'Complemento de 985 (base 1000) =', answer: 15, technique: 'nikhilam_complement' },
    { kind: 'calc', label: 'Complemento de 994 (base 1000) =', answer: 6, technique: 'nikhilam_complement' },
    { kind: 'calc', label: 'Complemento de 87 (base 100) =', answer: 13, technique: 'nikhilam_complement' },
    { kind: 'calc', label: 'Complemento de 4 (base 10) =', answer: 6, technique: 'nikhilam_complement' },
  ])
  qs.push(...nikPool.slice(0, 3))

  // ekadhikena — 3 de pool fixo
  const ekaPool: CalcQuestion[] = shuffle([
    { kind: 'calc', label: '35² =', answer: 1225, technique: 'ekadhikena' },
    { kind: 'calc', label: '45² =', answer: 2025, technique: 'ekadhikena' },
    { kind: 'calc', label: '55² =', answer: 3025, technique: 'ekadhikena' },
    { kind: 'calc', label: '65² =', answer: 4225, technique: 'ekadhikena' },
    { kind: 'calc', label: '75² =', answer: 5625, technique: 'ekadhikena' },
    { kind: 'calc', label: '85² =', answer: 7225, technique: 'ekadhikena' },
    { kind: 'calc', label: '95² =', answer: 9025, technique: 'ekadhikena' },
  ])
  qs.push(...ekaPool.slice(0, 3))

  // technique_pick — 3 de pool conceitual
  const pickPool: PickQuestion[] = shuffle([
    makePick(
      'No Trachtenberg, qual é o VIZINHO do dígito mais à direita de qualquer número?',
      '0 — não há dígito à direita',
      ['1', 'O próprio dígito', 'O penúltimo dígito']
    ),
    makePick(
      'O que é o LEADING ZERO no método Trachtenberg?',
      'Um zero imaginário adicionado à esquerda antes do cálculo',
      ['O primeiro zero do resultado', 'O carry inicial', 'O dígito menos significativo']
    ),
    makePick(
      'Qual é o MEIO-VIZINHO (half-neighbor) de 7?',
      '3 (divisão inteira de 7÷2)',
      ['3,5', '4', '2']
    ),
    makePick(
      'Em 65², qual é a parte ESQUERDA pelo Ekadhikena?',
      '42 (6×7)',
      ['36 (6²)', '30 (5×6)', '48 (6×8)']
    ),
    makePick(
      'No Nikhilam, qual BASE se usa para o número 93?',
      '100 (potência de 10 mais próxima acima)',
      ['90', '1000', '10']
    ),
    makePick(
      'No ×11, quando ocorre CARRY em uma posição?',
      'Quando dígito + vizinho ≥ 10',
      ['Quando o dígito é > 5', 'Sempre na última posição', 'Quando o vizinho é ímpar']
    ),
    makePick(
      'No ×12 Trachtenberg, qual operação se aplica em cada posição?',
      '2×dígito + vizinho + carry',
      ['Dígito + vizinho + carry', 'Dígito + 2×vizinho + carry', '2×vizinho + dígito + carry']
    ),
  ])
  qs.push(...pickPool.slice(0, 3))

  // Preenche até 15 se alguma geração falhou
  while (qs.length < TOTAL_QUESTIONS) {
    qs.push(ekaPool[qs.length % ekaPool.length])
  }

  return shuffle(qs.slice(0, TOTAL_QUESTIONS))
}

function buildQuestionsF2(): QuizQuestion[] {
  const qs: QuizQuestion[] = []

  // x6 — 3 geradas dinamicamente
  for (let i = 0; i < 3; i++) {
    try {
      const ex = generateExercise(
        { technique: 'x6', difficulty: 2, requiresCarry: 'mixed', digitCount: 2 },
        'full_answer'
      )
      qs.push({ kind: 'calc', label: `${ex.operandA} × 6 =`, answer: ex.correctAnswer, technique: 'x6' })
    } catch { /* ignora se geração falhar */ }
  }

  // x7 — 3 geradas dinamicamente
  for (let i = 0; i < 3; i++) {
    try {
      const ex = generateExercise(
        { technique: 'x7', difficulty: 2, requiresCarry: 'mixed', digitCount: 2 },
        'full_answer'
      )
      qs.push({ kind: 'calc', label: `${ex.operandA} × 7 =`, answer: ex.correctAnswer, technique: 'x7' })
    } catch { /* ignora se geração falhar */ }
  }

  // x5 — 3 geradas dinamicamente
  for (let i = 0; i < 3; i++) {
    try {
      const ex = generateExercise(
        { technique: 'x5', difficulty: 2, requiresCarry: 'mixed', digitCount: 2 },
        'full_answer'
      )
      qs.push({ kind: 'calc', label: `${ex.operandA} × 5 =`, answer: ex.correctAnswer, technique: 'x5' })
    } catch { /* ignora se geração falhar */ }
  }

  // ekanyunena — 3 de pool fixo
  const ekaPool2: CalcQuestion[] = shuffle([
    { kind: 'calc', label: '7 × 9 =', answer: 63, technique: 'ekanyunena' },
    { kind: 'calc', label: '47 × 99 =', answer: 4653, technique: 'ekanyunena' },
    { kind: 'calc', label: '36 × 99 =', answer: 3564, technique: 'ekanyunena' },
    { kind: 'calc', label: '8 × 99 =', answer: 792, technique: 'ekanyunena' },
    { kind: 'calc', label: '63 × 99 =', answer: 6237, technique: 'ekanyunena' },
    { kind: 'calc', label: '234 × 999 =', answer: 233766, technique: 'ekanyunena' },
  ])
  qs.push(...ekaPool2.slice(0, 3))

  // picks conceituais F2 — 3 de pool
  const pickPool2: PickQuestion[] = shuffle([
    makePick(
      'No ×6 Trachtenberg, o que acontece quando o DÍGITO ATUAL é ímpar?',
      'Some +5 ao resultado dessa posição',
      ['Multiplique o dígito por 2', 'Ignore o meio-vizinho', 'Carregue 1 para a próxima posição']
    ),
    makePick(
      'No ×7 Trachtenberg, qual é a fórmula para cada posição?',
      '2 × dígito + meio-vizinho + [+5 se ímpar] + carry',
      ['dígito + vizinho + carry', 'dígito + meio-vizinho + carry', '2 × vizinho + dígito + carry']
    ),
    makePick(
      'No ×5 Trachtenberg, o dígito atual entra diretamente na soma?',
      'Não — ele apenas decide se soma +5 (se ímpar)',
      ['Sim, é somado normalmente', 'Sim, é dobrado', 'Sim, mas apenas na última posição']
    ),
    makePick(
      'No Nikhilam Multiplicação, 97 × 98: qual é a PARTE ESQUERDA?',
      '95 (97 + desvio −2, ou 98 + desvio −3)',
      ['9506', '94', '96']
    ),
    makePick(
      '"Ekanyunena" significa em sânscrito:',
      '"Um a menos"',
      ['"Um a mais"', '"Dois vizinhos"', '"Base dez"']
    ),
  ])
  qs.push(...pickPool2.slice(0, 3))

  // Preenche até 15 se alguma geração falhou
  while (qs.length < TOTAL_QUESTIONS) {
    qs.push(ekaPool2[qs.length % ekaPool2.length])
  }

  return shuffle(qs.slice(0, TOTAL_QUESTIONS))
}

function buildQuestionsF3(): QuizQuestion[] {
  const qs: QuizQuestion[] = []

  // x9 — 3 geradas dinamicamente
  for (let i = 0; i < 3; i++) {
    try {
      const ex = generateExercise(
        { technique: 'x9', difficulty: 2, requiresCarry: 'mixed', digitCount: 2 },
        'full_answer'
      )
      qs.push({ kind: 'calc', label: `${ex.operandA} × 9 =`, answer: ex.correctAnswer, technique: 'x9' })
    } catch { /* ignora se geração falhar */ }
  }

  // x4 — 3 geradas dinamicamente
  for (let i = 0; i < 3; i++) {
    try {
      const ex = generateExercise(
        { technique: 'x4', difficulty: 2, requiresCarry: 'mixed', digitCount: 2 },
        'full_answer'
      )
      qs.push({ kind: 'calc', label: `${ex.operandA} × 4 =`, answer: ex.correctAnswer, technique: 'x4' })
    } catch { /* ignora se geração falhar */ }
  }

  // nikhilam_above — 3 de pool fixo
  const nikAbovePool: CalcQuestion[] = shuffle([
    { kind: 'calc', label: '102 × 104 =', answer: 10608, technique: 'nikhilam_above' },
    { kind: 'calc', label: '103 × 108 =', answer: 11124, technique: 'nikhilam_above' },
    { kind: 'calc', label: '106 × 108 =', answer: 11448, technique: 'nikhilam_above' },
    { kind: 'calc', label: '112 × 105 =', answer: 11760, technique: 'nikhilam_above' },
    { kind: 'calc', label: '101 × 109 =', answer: 11009, technique: 'nikhilam_above' },
  ])
  qs.push(...nikAbovePool.slice(0, 3))

  // urdhva_2x2 — 3 de pool fixo
  const urdhvaPool: CalcQuestion[] = shuffle([
    { kind: 'calc', label: '23 × 45 =', answer: 1035, technique: 'urdhva_2x2' },
    { kind: 'calc', label: '34 × 57 =', answer: 1938, technique: 'urdhva_2x2' },
    { kind: 'calc', label: '12 × 34 =', answer: 408, technique: 'urdhva_2x2' },
    { kind: 'calc', label: '21 × 43 =', answer: 903, technique: 'urdhva_2x2' },
    { kind: 'calc', label: '56 × 78 =', answer: 4368, technique: 'urdhva_2x2' },
  ])
  qs.push(...urdhvaPool.slice(0, 3))

  // yaavadunam — 3 de pool fixo
  const yaavaPool: CalcQuestion[] = shuffle([
    { kind: 'calc', label: '98² =', answer: 9604, technique: 'yaavadunam' },
    { kind: 'calc', label: '103² =', answer: 10609, technique: 'yaavadunam' },
    { kind: 'calc', label: '95² =', answer: 9025, technique: 'yaavadunam' },
    { kind: 'calc', label: '87² =', answer: 7569, technique: 'yaavadunam' },
    { kind: 'calc', label: '107² =', answer: 11449, technique: 'yaavadunam' },
  ])
  qs.push(...yaavaPool.slice(0, 3))

  // picks conceituais F3 — 3 de pool
  const pickPool3: PickQuestion[] = shuffle([
    makePick(
      'No ×9 Trachtenberg, qual fórmula se usa na POSIÇÃO 0 (extrema direita)?',
      '10 − dígito',
      ['9 − dígito', '9 − dígito + vizinho', '10 − dígito + carry']
    ),
    makePick(
      'No Urdhva-Tiryagbhyam 2×2, qual é o PASSO 2 (cruzado)?',
      'A×D + B×C + carry do passo 1',
      ['A×C + carry', 'B×D + carry', 'A×D + A×C + carry']
    ),
    makePick(
      'No Yaavadunam, 98²: qual é a PARTE ESQUERDA?',
      '96 (98 + desvio −2)',
      ['100', '9604', '94']
    ),
    makePick(
      'No Nikhilam Acima da Base, 102 × 104: a PARTE DIREITA tem quantos dígitos?',
      '2 dígitos (base 100 → 2 zeros)',
      ['1 dígito', '3 dígitos', 'Depende do desvio']
    ),
    makePick(
      'O ×8 Trachtenberg é equivalente a qual combinação?',
      '×9 − ×1 (o complemento é dobrado)',
      ['×4 × 2', '×5 + ×3', '×10 − ×3']
    ),
  ])
  qs.push(...pickPool3.slice(0, 3))

  // Preenche até 15 se alguma geração falhou
  while (qs.length < TOTAL_QUESTIONS) {
    qs.push(nikAbovePool[qs.length % nikAbovePool.length])
  }

  return shuffle(qs.slice(0, TOTAL_QUESTIONS))
}

function buildQuestionsF4(): QuizQuestion[] {
  const qs: QuizQuestion[] = []

  // two_hand — 3 de pool fixo (2×2 calculáveis mentalmente)
  const twoHandPool: CalcQuestion[] = shuffle([
    { kind: 'calc', label: '12 × 34 =', answer: 408, technique: 'two_hand' },
    { kind: 'calc', label: '23 × 45 =', answer: 1035, technique: 'two_hand' },
    { kind: 'calc', label: '34 × 27 =', answer: 918, technique: 'two_hand' },
    { kind: 'calc', label: '43 × 52 =', answer: 2236, technique: 'two_hand' },
    { kind: 'calc', label: '67 × 83 =', answer: 5561, technique: 'two_hand' },
  ])
  qs.push(...twoHandPool.slice(0, 3))

  // fast_add — 3 de pool fixo
  const fastAddPool: CalcQuestion[] = shuffle([
    { kind: 'calc', label: 'Adição rápida: 8+7+9+6+4 =', answer: 34, technique: 'fast_add' },
    { kind: 'calc', label: 'Adição rápida: 5+8+6+9+7 =', answer: 35, technique: 'fast_add' },
    { kind: 'calc', label: 'Adição rápida: 9+8+7+6+5 =', answer: 35, technique: 'fast_add' },
    { kind: 'calc', label: 'Adição rápida: 22+35+48 =', answer: 105, technique: 'fast_add' },
    { kind: 'calc', label: 'Adição rápida: 28+37+46 =', answer: 111, technique: 'fast_add' },
  ])
  qs.push(...fastAddPool.slice(0, 3))

  // nikhilam_mixed — 3 de pool fixo
  const nikMixedPool: CalcQuestion[] = shuffle([
    { kind: 'calc', label: '103 × 97 =', answer: 9991, technique: 'nikhilam_mixed' },
    { kind: 'calc', label: '108 × 95 =', answer: 10260, technique: 'nikhilam_mixed' },
    { kind: 'calc', label: '112 × 98 =', answer: 10976, technique: 'nikhilam_mixed' },
    { kind: 'calc', label: '105 × 96 =', answer: 10080, technique: 'nikhilam_mixed' },
    { kind: 'calc', label: '107 × 94 =', answer: 10058, technique: 'nikhilam_mixed' },
  ])
  qs.push(...nikMixedPool.slice(0, 3))

  // division — 2 de pool fixo
  const divPool: CalcQuestion[] = shuffle([
    { kind: 'calc', label: '2856 ÷ 7 =', answer: 408, technique: 'division' },
    { kind: 'calc', label: '1932 ÷ 4 =', answer: 483, technique: 'division' },
    { kind: 'calc', label: '3456 ÷ 8 =', answer: 432, technique: 'division' },
    { kind: 'calc', label: '2205 ÷ 5 =', answer: 441, technique: 'division' },
  ])
  qs.push(...divPool.slice(0, 2))

  // picks conceituais F4 — 4 de pool
  const pickPool4: PickQuestion[] = shuffle([
    makePick(
      'No método Trachtenberg "Duas Mãos", qual é o cruzamento da POSIÇÃO 1 de 23×45?',
      '2×5 + 3×4 (i+j=1: A[1]×B[0] + A[0]×B[1])',
      ['2×4 + 3×5', '2×4', '3×5 + 2×5']
    ),
    makePick(
      'No Nikhilam Misto (103×97), por que é necessário AJUSTAR o resultado?',
      'Porque a parte direita é negativa (desvios de sinais opostos)',
      ['Porque os desvios são iguais', 'Porque a base é 100', 'Porque um fator é primo']
    ),
    makePick(
      'Na Adição Rápida Trachtenberg, o que representa cada "marca" (dot)?',
      'Um carry de 10 para a coluna seguinte',
      ['Um erro de cálculo', 'O dígito final da coluna', 'Uma subtração de 5']
    ),
    makePick(
      'No Urdhva 3×3, quantos produtos são calculados no PASSO 3 (centro)?',
      '3 produtos: A×F + B×E + C×D',
      ['2 produtos', '4 produtos', '1 produto']
    ),
    makePick(
      'Para calcular 18% de 250 mentalmente, a decomposição mais eficiente é:',
      '10%(25) + 5%(12,5) + 3×1%(7,5) = 45',
      ['18÷100×250 diretamente', '20%−2% = 50−5 = 45', '9%×2 = 22,5×2 = 45']
    ),
  ])
  qs.push(...pickPool4.slice(0, 4))

  // Preenche até 15 se necessário
  while (qs.length < TOTAL_QUESTIONS) {
    qs.push(twoHandPool[qs.length % twoHandPool.length])
  }

  return shuffle(qs.slice(0, TOTAL_QUESTIONS))
}

// ─── Seletor de builder por fase ─────────────────────────────

const PHASE_CONFIG: Record<number, {
  moduleKey: string
  title: string
  topics: string[]
  builder: () => QuizQuestion[]
}> = {
  1: { moduleKey: 'phase1_quiz', title: 'Fase 1', topics: ['Vocabulário', '×11', '×12', 'Nikhilam', 'Ekadhikena'], builder: buildQuestionsF1 },
  2: { moduleKey: 'phase2_quiz', title: 'Fase 2', topics: ['×5', '×6', '×7', 'Nikhilam Mult.', 'Ekanyunena'], builder: buildQuestionsF2 },
  3: { moduleKey: 'phase3_quiz', title: 'Fase 3', topics: ['×9', '×8', '×4', '×3', 'Nikhilam Acima', 'Urdhva 2×2', 'Yaavadunam'], builder: buildQuestionsF3 },
  4: { moduleKey: 'phase4_quiz', title: 'Fase 4', topics: ['Duas Mãos', 'Adição Rápida', 'Urdhva 3×3', 'Nikhilam Misto', 'Divisão', 'Aplicações'], builder: buildQuestionsF4 },
}

// ─── Componente principal ────────────────────────────────────

export default function PhaseQuizPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { phase } = useParams<{ phase: string }>()
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)

  const phaseNum = Number(phase) || 1
  const config = PHASE_CONFIG[phaseNum] ?? PHASE_CONFIG[1]
  const MODULE_KEY = config.moduleKey

  const [screen, setScreen] = useState<QuizScreen>('loading')
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState<boolean[]>([])
  const [timeLeft, setTimeLeft] = useState(QUIZ_SECONDS)
  const [inputValue, setInputValue] = useState('')
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [flashColor, setFlashColor] = useState<'green' | 'red' | null>(null)
  const [attemptsData, setAttemptsData] = useState<AttemptsData>({ attempts: [], bestScore: 0 })
  const [xpGained, setXpGained] = useState(0)
  const [showXP, setShowXP] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const userId = user?.id

  // ─── Carregar tentativas anteriores ───────────────────────

  useEffect(() => {
    if (!userId) return
    // Load attempt history from localStorage (session_data not in DB schema)
    try {
      const stored = localStorage.getItem(`cm_quiz_attempts_${userId}_phase${phaseNum}`)
      if (stored) setAttemptsData(JSON.parse(stored) as AttemptsData)
    } catch {}
    setScreen('intro')
  }, [userId, phaseNum])

  // ─── Timer ────────────────────────────────────────────────

  useEffect(() => {
    if (screen !== 'question') return
    inputRef.current?.focus()
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current!)
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current!)
  }, [screen])

  useEffect(() => {
    if (timeLeft === 0 && screen === 'question') finishQuiz(answers)
  }, [timeLeft])

  // ─── Iniciar tentativa ────────────────────────────────────

  const startQuiz = () => {
    const qs = config.builder()
    setQuestions(qs)
    setCurrentIdx(0)
    setAnswers([])
    setTimeLeft(QUIZ_SECONDS)
    setInputValue('')
    setSelectedOption(null)
    setFlashColor(null)
    setScreen('question')
  }

  // ─── Avaliar resposta ─────────────────────────────────────

  const submitAnswer = useCallback((correct: boolean) => {
    setFlashColor(correct ? 'green' : 'red')
    setTimeout(() => setFlashColor(null), 400)

    const newAnswers = [...answers, correct]
    setAnswers(newAnswers)
    setInputValue('')
    setSelectedOption(null)

    if (currentIdx + 1 >= TOTAL_QUESTIONS) {
      clearInterval(timerRef.current!)
      finishQuiz(newAnswers)
    } else {
      setCurrentIdx(i => i + 1)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [answers, currentIdx, timeLeft])

  const handleCalcSubmit = useCallback(() => {
    const q = questions[currentIdx] as CalcQuestion
    const val = parseInt(inputValue.trim(), 10)
    if (isNaN(val)) return
    submitAnswer(val === q.answer)
  }, [questions, currentIdx, inputValue, submitAnswer])

  const handlePickSelect = useCallback((idx: number) => {
    const q = questions[currentIdx] as PickQuestion
    submitAnswer(idx === q.correctIndex)
  }, [questions, currentIdx, submitAnswer])

  const handleSkip = useCallback(() => {
    submitAnswer(false)
  }, [submitAnswer])

  // ─── Finalizar quiz ───────────────────────────────────────

  const finishQuiz = useCallback(async (finalAnswers: boolean[]) => {
    if (!userId || isSaving) return
    setIsSaving(true)
    clearInterval(timerRef.current!)

    const correct = finalAnswers.filter(Boolean).length
    const accuracy = Math.round((correct / TOTAL_QUESTIONS) * 100)
    const timeUsed = QUIZ_SECONDS - timeLeft
    const baseXP = accuracy  // accuracy% × 100 / 100 = accuracy (0–100)
    const bonus = timeLeft > 120 ? 20 : timeLeft > 60 ? 10 : 0
    const totalXP = baseXP + bonus

    const newAttempt: AttemptRecord = {
      score: totalXP,
      accuracy,
      timeUsed,
      date: new Date().toISOString(),
    }
    const updatedAttempts = [...attemptsData.attempts, newAttempt]
    const bestScore = Math.max(attemptsData.bestScore, totalXP)
    const newData: AttemptsData = { attempts: updatedAttempts, bestScore }

    try {
      // Persist attempt history in localStorage (session_data col not in DB schema)
      try { localStorage.setItem(`cm_quiz_attempts_${userId}_phase${phaseNum}`, JSON.stringify(newData)) } catch {}

      await supabase.from('mastery_checks').upsert(
        {
          user_id: userId,
          module_id: MODULE_KEY,
          check_date: new Date().toISOString().split('T')[0],
          accuracy,
          passed: accuracy >= 70,
        },
        { onConflict: 'user_id,module_id' }
      )

      if (totalXP > 0) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('xp_total')
          .eq('id', userId)
          .single()

        const currentXP = (profile?.xp_total ?? 0) as number

        await supabase.from('xp_transactions').insert({
          user_id: userId,
          amount: baseXP,
          reason: 'phase_quiz_complete' as any,
          reference_id: MODULE_KEY,
        })

        if (bonus > 0) {
          await supabase.from('xp_transactions').insert({
            user_id: userId,
            amount: bonus,
            reason: 'phase_quiz_time_bonus' as any,
            reference_id: MODULE_KEY,
          })
        }

        await supabase
          .from('profiles')
          .update({ xp_total: currentXP + totalXP })
          .eq('id', userId)

        await checkAndUnlockAchievements(userId)
        window.dispatchEvent(new Event('calcmaster:refresh'))
      }

      setAttemptsData(newData)
      setXpGained(totalXP)
      setShowXP(totalXP > 0)
      setScreen('results')
    } finally {
      setIsSaving(false)
    }
  }, [userId, isSaving, attemptsData, timeLeft])

  // ─── Render: Loading ──────────────────────────────────────

  if (screen === 'loading') {
    return (
      <AppShell>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
          <div style={{ width: 40, height: 40, border: '3px solid #7c3aed', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      </AppShell>
    )
  }

  const hPad = isNarrow ? '16px' : isMobile ? '24px' : '40px'
  const attemptsUsed = attemptsData.attempts.length
  const canRetry = attemptsUsed < MAX_ATTEMPTS

  // ─── Render: Intro ────────────────────────────────────────

  if (screen === 'intro') {
    const topics = config.topics
    return (
      <AppShell>
        <div style={{ maxWidth: 600, margin: '0 auto', padding: `32px ${hPad}` }}>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ textAlign: 'center', marginBottom: 32 }}>
              <div style={{ fontSize: 48, marginBottom: 8 }}>⚡</div>
              <h1 style={{ fontSize: isMobile ? 24 : 30, fontWeight: 700, color: '#fff', marginBottom: 8 }}>
                Simulado — {config.title}
              </h1>
              <p style={{ color: '#a1a1aa', fontSize: 15 }}>
                15 questões · 5 minutos · até 3 tentativas
              </p>
            </div>

            {/* Tópicos cobertos */}
            <div style={{ background: '#18181b', borderRadius: 12, padding: '20px 24px', marginBottom: 20 }}>
              <p style={{ color: '#71717a', fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', marginBottom: 12, textTransform: 'uppercase' }}>
                Conteúdo avaliado
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {topics.map(t => (
                  <span key={t} style={{ background: '#3f3f46', color: '#e4e4e7', fontSize: 13, padding: '4px 12px', borderRadius: 999, fontWeight: 500 }}>
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {/* XP */}
            <div style={{ background: '#18181b', borderRadius: 12, padding: '20px 24px', marginBottom: 20 }}>
              <p style={{ color: '#71717a', fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', marginBottom: 12, textTransform: 'uppercase' }}>
                Recompensa XP
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#a1a1aa', fontSize: 14 }}>Por acerto (100%)</span>
                  <span style={{ color: '#a78bfa', fontWeight: 700 }}>até 100 XP</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#a1a1aa', fontSize: 14 }}>Bônus de velocidade (&gt;2 min restantes)</span>
                  <span style={{ color: '#fbbf24', fontWeight: 700 }}>+20 XP</span>
                </div>
                <div style={{ height: 1, background: '#3f3f46', margin: '4px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>Máximo por tentativa</span>
                  <span style={{ color: '#34d399', fontWeight: 700, fontSize: 16 }}>120 XP</span>
                </div>
              </div>
            </div>

            {/* Tentativas */}
            <div style={{ background: '#18181b', borderRadius: 12, padding: '20px 24px', marginBottom: 28 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <p style={{ color: '#71717a', fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  Tentativas
                </p>
                <span style={{ color: attemptsUsed >= MAX_ATTEMPTS ? '#f87171' : '#a1a1aa', fontSize: 14 }}>
                  {attemptsUsed} / {MAX_ATTEMPTS} usadas
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {Array.from({ length: MAX_ATTEMPTS }).map((_, i) => (
                  <div key={i} style={{
                    flex: 1, height: 8, borderRadius: 4,
                    background: i < attemptsUsed ? '#7c3aed' : '#3f3f46',
                  }} />
                ))}
              </div>
              {attemptsData.bestScore > 0 && (
                <p style={{ color: '#a1a1aa', fontSize: 13, marginTop: 10 }}>
                  Melhor pontuação: <strong style={{ color: '#a78bfa' }}>{attemptsData.bestScore} XP</strong>
                </p>
              )}
            </div>

            {attemptsData.attempts.length > 0 && (
              <div style={{ background: '#18181b', borderRadius: 12, padding: '16px 24px', marginBottom: 24 }}>
                <p style={{ color: '#71717a', fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', marginBottom: 12, textTransform: 'uppercase' }}>
                  Histórico
                </p>
                {attemptsData.attempts.slice(-3).map((a, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#a1a1aa', padding: '4px 0' }}>
                    <span>Tentativa {i + 1}</span>
                    <span>{a.accuracy}% acertos · {a.score} XP · {Math.floor(a.timeUsed / 60)}m{a.timeUsed % 60}s</span>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={startQuiz}
              disabled={!canRetry}
              style={{
                width: '100%', padding: '14px', borderRadius: 10,
                background: canRetry ? '#7c3aed' : '#3f3f46',
                color: canRetry ? '#fff' : '#71717a',
                fontSize: 16, fontWeight: 700, border: 'none',
                cursor: canRetry ? 'pointer' : 'not-allowed',
                transition: 'opacity 0.2s',
              }}
            >
              {attemptsUsed === 0 ? 'Iniciar Simulado' : canRetry ? `Tentar Novamente (${MAX_ATTEMPTS - attemptsUsed} restante${MAX_ATTEMPTS - attemptsUsed !== 1 ? 's' : ''})` : 'Limite de tentativas atingido'}
            </button>

            <button
              onClick={() => navigate('/skill-tree')}
              style={{ width: '100%', marginTop: 12, padding: '12px', background: 'transparent', color: '#71717a', fontSize: 14, border: 'none', cursor: 'pointer' }}
            >
              Voltar ao Mapa
            </button>
          </motion.div>
        </div>
      </AppShell>
    )
  }

  // ─── Render: Question ─────────────────────────────────────

  if (screen === 'question') {
    const q = questions[currentIdx]
    const progress = currentIdx / TOTAL_QUESTIONS
    const timerPct = timeLeft / QUIZ_SECONDS
    const timerColor = timeLeft <= 60 ? '#ef4444' : timeLeft <= 120 ? '#f59e0b' : '#7c3aed'

    return (
      <AppShell>
        <div style={{ maxWidth: 560, margin: '0 auto', padding: `24px ${hPad}` }}>

          {/* Header: progresso + timer */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
            <div style={{ flex: 1, height: 6, background: '#27272a', borderRadius: 3, overflow: 'hidden' }}>
              <motion.div
                style={{ height: '100%', background: '#7c3aed', borderRadius: 3 }}
                animate={{ width: `${progress * 100}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <span style={{ color: '#a1a1aa', fontSize: 13, minWidth: 48, textAlign: 'right' }}>
              {currentIdx + 1}/{TOTAL_QUESTIONS}
            </span>
          </div>

          {/* Timer */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 12, color: '#71717a' }}>Tempo</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: timerColor }}>
                {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}
              </span>
            </div>
            <div style={{ height: 4, background: '#27272a', borderRadius: 2, overflow: 'hidden' }}>
              <motion.div
                style={{ height: '100%', borderRadius: 2, background: timerColor }}
                animate={{ width: `${timerPct * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>

          {/* Card da questão */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIdx}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              style={{
                background: flashColor === 'green' ? '#052e16' : flashColor === 'red' ? '#1c0a0a' : '#18181b',
                border: `1.5px solid ${flashColor === 'green' ? '#16a34a' : flashColor === 'red' ? '#dc2626' : '#3f3f46'}`,
                borderRadius: 14,
                padding: '28px 24px',
                marginBottom: 20,
                transition: 'background 0.2s, border-color 0.2s',
              }}
            >
              {q.kind === 'calc' ? (
                <>
                  <p style={{ color: '#a1a1aa', fontSize: 12, marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Calcule
                  </p>
                  <p style={{ fontSize: isMobile ? 26 : 32, fontWeight: 700, color: '#fff', marginBottom: 24, letterSpacing: '-0.02em' }}>
                    {q.label}
                  </p>
                  <input
                    ref={inputRef}
                    type="number"
                    inputMode="numeric"
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') handleCalcSubmit() }}
                    placeholder="Resposta"
                    style={{
                      width: '100%', padding: '12px 16px', background: '#27272a',
                      border: '1.5px solid #3f3f46', borderRadius: 8,
                      color: '#fff', fontSize: 18, fontWeight: 600,
                      outline: 'none', boxSizing: 'border-box',
                    }}
                  />
                  <button
                    onClick={handleCalcSubmit}
                    disabled={!inputValue.trim()}
                    style={{
                      width: '100%', marginTop: 12, padding: '12px',
                      background: inputValue.trim() ? '#7c3aed' : '#27272a',
                      color: inputValue.trim() ? '#fff' : '#52525b',
                      border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 600,
                      cursor: inputValue.trim() ? 'pointer' : 'not-allowed',
                    }}
                  >
                    Confirmar
                  </button>
                </>
              ) : (
                <>
                  <p style={{ color: '#a1a1aa', fontSize: 12, marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Escolha a resposta correta
                  </p>
                  <p style={{ fontSize: isMobile ? 16 : 18, fontWeight: 600, color: '#fff', marginBottom: 20, lineHeight: 1.5 }}>
                    {q.prompt}
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {q.options.map((opt, i) => (
                      <button
                        key={i}
                        onClick={() => handlePickSelect(i)}
                        style={{
                          padding: '12px 16px', textAlign: 'left',
                          background: selectedOption === i ? '#3b0764' : '#27272a',
                          border: `1.5px solid ${selectedOption === i ? '#7c3aed' : '#3f3f46'}`,
                          borderRadius: 8, color: '#e4e4e7', fontSize: 14,
                          cursor: 'pointer', transition: 'all 0.15s',
                        }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>

          <button
            onClick={handleSkip}
            style={{ width: '100%', padding: '10px', background: 'transparent', color: '#52525b', fontSize: 13, border: '1px solid #27272a', borderRadius: 8, cursor: 'pointer' }}
          >
            Pular (conta como errado)
          </button>
        </div>

        {showXP && <XPFloatAnimation amount={xpGained} onComplete={() => setShowXP(false)} />}
      </AppShell>
    )
  }

  // ─── Render: Results ──────────────────────────────────────

  const correct = answers.filter(Boolean).length
  const accuracy = Math.round((correct / TOTAL_QUESTIONS) * 100)
  const currentAttempts = attemptsData.attempts
  const lastAttempt = currentAttempts[currentAttempts.length - 1]

  return (
    <AppShell>
      <div style={{ maxWidth: 560, margin: '0 auto', padding: `32px ${hPad}` }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>

          {/* Resultado */}
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <div style={{ fontSize: 52, marginBottom: 8 }}>
              {accuracy >= 80 ? '🏆' : accuracy >= 60 ? '⭐' : '📚'}
            </div>
            <h2 style={{ fontSize: 28, fontWeight: 700, color: '#fff', marginBottom: 4 }}>
              {accuracy}% de acertos
            </h2>
            <p style={{ color: '#a1a1aa', fontSize: 15 }}>
              {correct} de {TOTAL_QUESTIONS} questões corretas
            </p>
            {lastAttempt && (
              <p style={{ color: '#a78bfa', fontSize: 18, fontWeight: 700, marginTop: 12 }}>
                +{lastAttempt.score} XP ganhos
              </p>
            )}
          </div>

          {/* Histórico de tentativas */}
          <div style={{ background: '#18181b', borderRadius: 12, padding: '20px 24px', marginBottom: 24 }}>
            <p style={{ color: '#71717a', fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', marginBottom: 14, textTransform: 'uppercase' }}>
              Histórico de tentativas
            </p>
            {currentAttempts.map((a, i) => (
              <div
                key={i}
                style={{
                  display: 'flex', justifyContent: 'space-between',
                  padding: '8px 0',
                  borderBottom: i < currentAttempts.length - 1 ? '1px solid #27272a' : 'none',
                }}
              >
                <span style={{ color: '#a1a1aa', fontSize: 14 }}>Tentativa {i + 1}</span>
                <div style={{ display: 'flex', gap: 16, fontSize: 14 }}>
                  <span style={{ color: '#71717a' }}>{a.accuracy}%</span>
                  <span style={{ color: '#a78bfa', fontWeight: 600 }}>{a.score} XP</span>
                </div>
              </div>
            ))}
            {attemptsData.bestScore > 0 && (
              <p style={{ color: '#34d399', fontSize: 13, marginTop: 12, textAlign: 'right', fontWeight: 600 }}>
                Melhor: {attemptsData.bestScore} XP
              </p>
            )}
          </div>

          {/* Ações */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {canRetry ? (
              <button
                onClick={startQuiz}
                style={{
                  width: '100%', padding: '14px', borderRadius: 10,
                  background: '#7c3aed', color: '#fff',
                  fontSize: 16, fontWeight: 700, border: 'none', cursor: 'pointer',
                }}
              >
                Tentar Novamente ({MAX_ATTEMPTS - currentAttempts.length} restante{MAX_ATTEMPTS - currentAttempts.length !== 1 ? 's' : ''})
              </button>
            ) : (
              <div style={{ padding: '14px', borderRadius: 10, background: '#18181b', textAlign: 'center', color: '#71717a', fontSize: 14 }}>
                Limite de tentativas atingido — volte amanhã!
              </div>
            )}
            <button
              onClick={() => navigate('/skill-tree')}
              style={{
                width: '100%', padding: '12px', borderRadius: 10,
                background: 'transparent', color: '#a1a1aa',
                fontSize: 15, fontWeight: 600, border: '1px solid #3f3f46', cursor: 'pointer',
              }}
            >
              Ver Mapa de Progresso
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              style={{ width: '100%', padding: '12px', background: 'transparent', color: '#52525b', fontSize: 13, border: 'none', cursor: 'pointer' }}
            >
              Ir ao Dashboard
            </button>
          </div>
        </motion.div>
      </div>

      {showXP && <XPFloatAnimation amount={xpGained} onComplete={() => setShowXP(false)} />}
    </AppShell>
  )
}
