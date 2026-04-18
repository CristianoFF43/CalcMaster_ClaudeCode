// ============================================================
// CalcMaster — LessonFlow
// Orquestrador das 5 etapas de cada lição:
// 1. Teoria  2. Guiado  3. fill_step  4. full_answer  5. Speed
// ============================================================

import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { generateSession, generateExercise, supportsGeneratedExercises } from '@/lib/exercise-generator'
import type { ExerciseConfig, GeneratedExercise, Technique } from '@/types/exercise.types'
import { CURRICULUM } from '@/constants/curriculum'
import ExerciseRenderer from './ExerciseRenderer'
import XPFloatAnimation from '@/components/gamification/XPFloatAnimation'
import AchievementModal from '@/components/gamification/AchievementModal'
import { useIsMobile } from '@/hooks/useIsMobile'

interface LessonFlowProps {
  moduleId: string
  lessonId: string
  technique: Technique
  multiplier: number
  stageCount: number
  isFreeLesson: boolean
  userId: string
  streakMultiplier?: number
  onComplete: (result: { totalXP: number; accuracy: number }) => void
}

type LessonStage = 'intro' | 'guided' | 'fill_step' | 'full_answer' | 'speed' | 'complete'
const EXERCISES_PER_STAGE = 3

export function getLessonStageSequence(hasGeneratedExercises: boolean): LessonStage[] {
  return hasGeneratedExercises
    ? ['intro', 'guided', 'fill_step', 'full_answer', 'speed', 'complete']
    : ['intro', 'guided', 'fill_step', 'full_answer', 'complete']
}

// Theory content per technique
const THEORY: Record<string, { title: string; rules: string[]; example: string; tip: string }> = {
  vocabulary: {
    title: 'Vocabulário Trachtenberg',
    rules: [
      'VIZINHO: o dígito imediatamente à direita de cada posição. O dígito mais à direita do número sempre tem vizinho 0 — não há nada além dele. Em 473: vizinho(4)=7, vizinho(7)=3, vizinho(3)=0.',
      'LEADING ZERO: todo número ganha um zero imaginário à esquerda antes do cálculo. 473 vira [0]473. Sem esse zero, o último passo seria impossível — é ele que fecha o resultado.',
      'MEIO-VIZINHO: divida o vizinho por 2 e ignore qualquer decimal (divisão inteira). Par: 6÷2=3, 8÷2=4. Ímpar: 7÷2=3 (descarte o ,5), 9÷2=4 (descarte o ,5). Tabela: 0→0 | 1→0 | 2→1 | 3→1 | 4→2 | 5→2 | 6→3 | 7→3 | 8→4 | 9→4.',
      'REGRA DO ÍMPAR (+5): em cada posição, olhe para o DÍGITO ATUAL — não o vizinho. Se ele for ímpar (1, 3, 5, 7 ou 9), some +5 ao total daquela posição. Se for par (0, 2, 4, 6, 8), não some nada. Ex.: dígito 7 → ímpar → +5. Dígito 6 → par → +0.',
    ],
    example: 'Em 473: vizinho(4)=7 → meio-vizinho=3 | vizinho(7)=3 → meio-vizinho=1 | vizinho(3)=0 → meio-vizinho=0. Dígitos ímpares: 7 e 3 → ambos recebem +5 quando calculados.',
    tip: 'Esses 4 conceitos são o alicerce de TODAS as técnicas Trachtenberg (×5, ×6, ×7, ×4, ×11, ×12). Domine-os agora e os próximos módulos farão sentido imediato.',
  },
  x11: {
    title: 'Trachtenberg ×11',
    rules: [
      'Percorra o número da direita para a esquerda, posição por posição.',
      'Cada posição: escreva (dígito + vizinho + carry anterior).',
      'Se resultado ≥ 10: escreva só as unidades e carregue 1 para a próxima posição.',
      'No final (leading zero): escreva apenas o carry restante.',
    ],
    example: 'SEM carry: 36×11 → 6 | 3+6=9 | 3 → 396\nCOM carry: 75×11 → 5 | 7+5=12→escreve 2, carry 1 | 7+1=8 → 825',
    tip: 'O carry aparece sempre que dois dígitos somam ≥ 10. Treine: 5+7, 6+8, 7+9...',
  },
  x12: {
    title: 'Trachtenberg ×12',
    rules: [
      'Percorra da direita para a esquerda.',
      'Cada posição: escreva (2×dígito + vizinho + carry).',
      'Se resultado ≥ 10: escreva as unidades e carregue 1.',
      'No leading zero: 2×0 + último dígito + carry.',
    ],
    example: 'SEM carry: 23×12 → 2×3=6 | 2×2+3=7 | 2×0+2=2 → 276\nCOM carry: 34×12 → 2×4=8 | 2×3+4=10→escreve 0, carry 1 | 0+3+1=4 → 408',
    tip: 'Memorize os dobros (2,4,6,8,10,12,14,16,18) antes de praticar. São a base do ×12.',
  },
  x6: {
    title: 'Regra do ×6',
    rules: [
      'Dígito + metade do vizinho (arredonde para baixo).',
      'Se o dígito for ímpar, some +5.',
      'Aplique carry quando ≥ 10.',
    ],
    example: '37 × 6 = 222',
    tip: 'A "regra do ímpar" (+5) aparece em ×5, ×6, ×7, ×4 — aprenda uma vez, use em todas.',
  },
  x7: {
    title: 'Regra do ×7',
    rules: [
      '2 × dígito + metade do vizinho.',
      'Se o dígito for ímpar, some +5.',
    ],
    example: '34 × 7 = 238',
    tip: 'Não confunda com ×6: aqui o dígito é dobrado antes de somar o meio-vizinho.',
  },
  x5: {
    title: 'Regra do ×5',
    rules: [
      'Apenas metade do vizinho — o dígito não entra no cálculo!',
      'Se o dígito for ímpar, some +5.',
    ],
    example: '36 × 5 = 180',
    tip: 'O ×5 é a técnica mais contra-intuitiva: o dígito atual não é usado diretamente.',
  },
  x9: {
    title: 'Regra do ×9',
    rules: [
      'Posição 0 (extrema direita): 10 − dígito.',
      'Posições intermediárias: 9 − dígito + vizinho + carry.',
      'Leading zero: vizinho − 1 + carry.',
    ],
    example: '43 × 9 = 387',
    tip: 'O ×9 usa subtração, não adição. Cuidado com a diferença entre 10-d e 9-d.',
  },
  x8: {
    title: 'Regra do ×8',
    rules: [
      'Posição 0: 10 − dígito, carregue se necessário.',
      'Intermediárias: 9 − dígito + vizinho + carry (com correção de paridade).',
    ],
    example: '43 × 8 = 344',
    tip: 'O ×8 é o ×9 com uma pequena variação no complemento.',
  },
  x4: {
    title: 'Regra do ×4',
    rules: [
      'Complemento do dígito em relação a 10 ou 9.',
      'Some metade do vizinho e regra do ímpar (+5).',
    ],
    example: '52 × 4 = 208',
    tip: 'O ×4 combina todas as habilidades anteriores. Treine cada componente separadamente.',
  },
  x3: {
    title: 'Regra do ×3',
    rules: [
      'A regra mais complexa do método Trachtenberg.',
      'Combina complemento duplo + meio-vizinho + regra do ímpar.',
    ],
    example: '52 × 3 = 156',
    tip: 'Chegando aqui, você já domina todo o sistema Trachtenberg!',
  },
  nikhilam_complement: {
    title: 'Nikhilam — Complemento',
    rules: [
      'Encontre a potência de 10 mais próxima (base).',
      'Subtraia cada número da base para obter o desvio.',
    ],
    example: '97 → desvio = −3 (em relação a 100)',
    tip: 'O conceito de desvio é a base de toda a Matemática Védica.',
  },
  ekadhikena: {
    title: 'Ekadhikena — Quadrados em 5',
    rules: [
      'Para N5²: parte esquerda = N × (N + 1)',
      'Parte direita = sempre 25',
    ],
    example: '65² = 6×7 | 25 = 4225',
    tip: 'Memorize o padrão: esquerda cresce, direita é sempre 25.',
  },
  default: {
    title: 'Técnica de Cálculo Mental',
    rules: ['Siga as etapas guiadas para aprender a técnica.'],
    example: 'Pratique com os exercícios a seguir.',
    tip: 'Concentre-se em entender o padrão antes de ganhar velocidade.',
  },
}

function getTheory(technique: string) {
  if (THEORY[technique]) return THEORY[technique]

  const curriculumModule = CURRICULUM.find(m => m.technique === technique)
  if (curriculumModule) {
    return {
      title: curriculumModule.title,
      rules: [
        curriculumModule.description,
        'Pratique em blocos curtos e valide cada resultado antes de acelerar.',
        'Combine com revisao ativa para consolidar memorizacao da tecnica.',
      ],
      example: `Tecnica: ${curriculumModule.technique} | Sistema: ${curriculumModule.system}`,
      tip: 'Foque em consistencia primeiro; velocidade vem com repeticao correta.',
    }
  }

  return THEORY.default
}

export default function LessonFlow({
  technique,
  multiplier: _multiplier,
  stageCount: _stageCount,
  userId: _userId,
  streakMultiplier = 1,
  onComplete,
}: LessonFlowProps) {
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)
  const [stage, setStage] = useState<LessonStage>('intro')
  const [stageProgress, setStageProgress] = useState(0)
  const [totalXP, setTotalXP] = useState(0)
  const [wrongCount, setWrongCount] = useState(0)
  const [totalAnswers, setTotalAnswers] = useState(0)
  const [correctAnswers, setCorrectAnswers] = useState(0)
  const [showXP, setShowXP] = useState(false)
  const [lastXP, setLastXP] = useState(0)
  const advancingRef = useRef(false)
  const [achievement, setAchievement] = useState<{
    id: string; title: string; description: string; icon: string; xpBonus: number
  } | null>(null)

  const hasGeneratedExercises = supportsGeneratedExercises(technique)

  const [exercises, setExercises] = useState<GeneratedExercise[]>(() =>
    generateInitialExercises(technique, 'guided')
  )

  const stageSequence: LessonStage[] = useMemo(
    () => getLessonStageSequence(hasGeneratedExercises),
    [hasGeneratedExercises]
  )
  const stageLabels: Record<LessonStage, string> = {
    intro: '1 Teoria',
    guided: '2 Guiado',
    fill_step: '3 Preencha',
    full_answer: '4 Resposta',
    speed: '5 Speed',
    complete: 'Completo',
  }
  const stageIndexRaw = stageSequence.indexOf(stage)
  const stageIndex = stageIndexRaw === -1 ? 0 : stageIndexRaw
  const progressPercent = ((stageIndex) / (stageSequence.length - 1)) * 100

  const practiceStages: LessonStage[] = stageSequence.filter(s => s !== 'intro' && s !== 'complete')
  const stagePracticeIndex = Math.max(0, practiceStages.indexOf(stage))
  const safeStageProgress = Math.min(stageProgress, EXERCISES_PER_STAGE - 1)
  const conceptCards = useMemo(() => getConceptCardsForTechnique(technique), [technique])
  const conceptCardIndex = stagePracticeIndex * EXERCISES_PER_STAGE + safeStageProgress

  useEffect(() => {
    advancingRef.current = false
    setStage('intro')
    setStageProgress(0)
    setTotalXP(0)
    setWrongCount(0)
    setTotalAnswers(0)
    setCorrectAnswers(0)
    setShowXP(false)
    setLastXP(0)
    setAchievement(null)
    setExercises(generateInitialExercises(technique, 'guided'))
  }, [technique])
  const advanceStage = useCallback(() => {
    advancingRef.current = false
    const nextIdx = stageIndex + 1
    if (nextIdx >= stageSequence.length - 1) {
      const acc = totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : 100
      setStage('complete')
      onComplete({ totalXP, accuracy: acc })
    } else {
      const nextStage = stageSequence[nextIdx]
      setStage(nextStage)
      setStageProgress(0)
      // Generate new exercises for the next stage
      setExercises(generateInitialExercises(technique, nextStage))
    }
  }, [stageIndex, stageSequence, totalXP, totalAnswers, correctAnswers, technique, onComplete])

  const handleCorrect = useCallback((xpEarned: number) => {
    if (advancingRef.current) return

    const bonusXP = Math.round(xpEarned * streakMultiplier)
    setTotalXP(prev => prev + bonusXP)
    setLastXP(bonusXP)
    setShowXP(true)
    setWrongCount(0)
    setCorrectAnswers(c => c + 1)
    setTotalAnswers(t => t + 1)

    setStageProgress(prev => {
      const next = prev + 1
      if (next >= EXERCISES_PER_STAGE && !advancingRef.current) {
        advancingRef.current = true
        setTimeout(() => {
          advanceStage()
        }, 500)
      }
      return next
    })
  }, [streakMultiplier, advanceStage])

  const handleWrong = useCallback(() => {
    setWrongCount(w => w + 1)
    setTotalAnswers(t => t + 1)
  }, [])

  const currentExercise = exercises[Math.min(safeStageProgress, exercises.length - 1)]

  const theory = getTheory(technique)

  return (
    <div style={styles.root}>
      {/* Progress bar */}
      <div style={styles.progressHeader}>
        <div style={styles.stagePills}>
          {stageSequence.slice(0, -1).map((s, i) => (
            <div
              key={s}
              style={{
                ...styles.stagePill,
                ...(i < stageIndex ? styles.stagePillDone : {}),
                ...(i === stageIndex ? styles.stagePillActive : {}),
              }}
            >
              {stageLabels[s]}
            </div>
          ))}
        </div>
        <div style={styles.progressTrack}>
          <motion.div
            style={styles.progressFill}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Stage content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={stage}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          style={styles.content}
        >
          {/* ── Stage: Intro / Theory ── */}
          {stage === 'intro' && (
            <div style={{
              ...styles.introCard,
              padding: isNarrow ? '20px 14px' : isMobile ? '24px 18px' : '32px 28px',
              gap: isMobile ? 14 : 20,
            }}>
              <div style={styles.introLabel}>Teoria</div>
              <h2 style={{
                ...styles.introTitle,
                fontSize: isNarrow ? 19 : isMobile ? 22 : 26,
              }}>{theory.title}</h2>

              <div style={styles.rulesList}>
                {theory.rules.map((rule, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    style={styles.ruleItem}
                  >
                    <span style={styles.ruleNum}>{i + 1}</span>
                    <span style={{
                      ...styles.ruleText,
                      fontSize: isMobile ? 13.5 : 15,
                    }}>{rule}</span>
                  </motion.div>
                ))}
              </div>

              <div style={styles.exampleBox}>
                <span style={styles.exampleLabel}>Exemplo</span>
                <span style={{
                  ...styles.exampleText,
                  fontSize: isMobile ? 12.5 : 14,
                }}>{theory.example}</span>
              </div>

              <div style={styles.tipBox}>
                <span style={styles.tipIcon}>💡</span>
                <span style={{
                  ...styles.tipText,
                  fontSize: isMobile ? 13 : 14,
                }}>{theory.tip}</span>
              </div>

              <motion.button
                style={{
                  ...styles.primaryBtn,
                  fontSize: isMobile ? 14 : 15,
                  padding: isMobile ? '11px 16px' : '13px 20px',
                }}
                onClick={() => setStage('guided')}
                whileHover={{ boxShadow: '0 0 24px rgba(124,58,237,0.5)' }}
                whileTap={{ scale: 0.97 }}
              >
                Entendido — Praticar →
              </motion.button>
            </div>
          )}

          {/* ── Stages: Guided / fill_step / full_answer / speed ── */}
          {(stage === 'guided' || stage === 'fill_step' || stage === 'full_answer' || stage === 'speed') && (
            <div style={styles.exerciseWrap}>
              <div style={styles.exerciseHeader}>
                <span style={styles.exerciseStageLabel}>{stageLabels[stage]}</span>
                <div style={styles.exerciseProgress}>
                  {Array.from({ length: EXERCISES_PER_STAGE }).map((_, i) => (
                    <div
                      key={i}
                      style={{
                        ...styles.exerciseDot,
                        ...(i < safeStageProgress ? styles.exerciseDotDone : {}),
                        ...(i === safeStageProgress ? styles.exerciseDotActive : {}),
                      }}
                    />
                  ))}
                </div>
              </div>

              {stage === 'speed' && (
                <div style={styles.speedHint}>
                  ⚡ Responda o mais rápido que conseguir — só a resposta final
                </div>
              )}

              {currentExercise ? (
                <ExerciseRenderer
                  exercise={currentExercise}
                  mode={stage === 'speed' ? 'speed' : (stage as 'guided' | 'fill_step' | 'full_answer')}
                  onCorrect={handleCorrect}
                  onWrong={handleWrong}
                  multiplier={streakMultiplier}
                />
              ) : (
                // Cartões de conceito para técnicas sem exercícios numéricos (ex: vocabulary)
                <ConceptCard
                  cards={conceptCards}
                  cardIndex={conceptCardIndex}
                  stage={stage}
                  onConfirm={() => handleCorrect(10)}
                />
              )}

              <div style={styles.xpCounter}>
                <span style={styles.xpLabel}>XP nesta lição:</span>
                <span style={styles.xpValue}>{totalXP}</span>
              </div>
            </div>
          )}

          {/* ── Stage: Complete ── */}
          {stage === 'complete' && (
            <div style={styles.completeCard}>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                style={styles.completeStar}
              >
                ★
              </motion.div>
              <h2 style={styles.completeTitle}>Lição Completa!</h2>
              <div style={styles.completeXP}>
                +{totalXP} XP
              </div>
              {wrongCount === 0 && (
                <div style={styles.perfectBadge}>Perfeito! Sem erros 🎯</div>
              )}
              <div style={styles.completeActions}>
                <motion.button
                  style={styles.primaryBtn}
                  onClick={() => navigate('/skill-tree')}
                  whileTap={{ scale: 0.97 }}
                >
                  Ver Mapa →
                </motion.button>
                <motion.button
                  style={styles.secondaryBtn}
                  onClick={() => navigate('/dashboard')}
                  whileTap={{ scale: 0.97 }}
                >
                  Início
                </motion.button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* XP Float */}
      {showXP && (
        <XPFloatAnimation
          amount={lastXP}
          multiplier={streakMultiplier > 1 ? streakMultiplier : undefined}
          onComplete={() => setShowXP(false)}
        />
      )}

      {/* Achievement Modal */}
      <AchievementModal
        achievement={achievement}
        onClose={() => setAchievement(null)}
      />
    </div>
  )
}

// ─── Cartões de conceito para módulos sem exercícios numéricos ────────────
const VOCAB_CARDS: Array<{ icon: string; title: string; body: string; example: string }> = [
  {
    icon: 'V',
    title: 'Vizinho',
    body: 'O vizinho de um dígito é o dígito imediatamente à sua direita. O dígito mais à direita do número tem vizinho 0 — pois não existe nada além dele.',
    example: 'Em 473: vizinho(4)=7, vizinho(7)=3, vizinho(3)=0.',
  },
  {
    icon: 'M',
    title: 'Meio-vizinho',
    body: 'Meio-vizinho = vizinho ÷ 2, ignorando qualquer decimal (divisão inteira). Vizinho par → divida normalmente. Vizinho ímpar → descarte o ",5".',
    example: 'Tabela: 0→0 | 1→0 | 2→1 | 3→1 | 4→2 | 5→2 | 6→3 | 7→3 | 8→4 | 9→4.',
  },
  {
    icon: 'L',
    title: 'Leading Zero',
    body: 'Todo número recebe um zero imaginário à esquerda antes do cálculo. Esse zero é o "vizinho" do primeiro dígito e garante que o resultado fique completo.',
    example: '473 → [0]473. Vizinho do 4 é esse zero: vizinho(4)=0.',
  },
  {
    icon: '+5',
    title: 'Regra do Ímpar',
    body: 'Em cada posição, observe o DÍGITO ATUAL — não o vizinho. Se ele for ímpar (1, 3, 5, 7, 9), some +5 ao resultado daquela posição. Dígito par → nenhuma adição.',
    example: 'Dígito 7 → ímpar → +5. Dígito 8 → par → +0. Dígito 3 → ímpar → +5.',
  },
  {
    icon: 'R1',
    title: 'Revisão: Lendo Vizinhos',
    body: 'Pratique ler vizinhos da direita para a esquerda — é sempre essa a direção do cálculo Trachtenberg. Para cada posição, identifique o par (dígito atual, vizinho).',
    example: 'Em 582: pos0→(2,0), pos1→(8,2), pos2→(5,8), pos3→(0,5).',
  },
  {
    icon: 'R2',
    title: 'Revisão: Meio-vizinhos',
    body: 'Regra rápida: vizinho par → divida por 2. Vizinho ímpar → subtraia 1, depois divida por 2. O resultado é sempre um número inteiro.',
    example: 'Ímpares: 9→4, 7→3, 5→2, 3→1, 1→0. Pares: 8→4, 6→3, 4→2, 2→1, 0→0.',
  },
  {
    icon: 'C',
    title: 'Checklist Mental',
    body: 'A ordem certa em cada posição: ① dígito atual → ② vizinho → ③ meio-vizinho → ④ regra do ímpar (+5?) → ⑤ some o carry → ⑥ escreva o dígito das unidades.',
    example: 'Nunca pule etapas. A consistência na ordem evita 90% dos erros.',
  },
  {
    icon: 'K',
    title: 'Carry (Transporte)',
    body: 'Se o resultado de uma posição for 10 ou mais, escreva apenas o dígito das unidades e transporte a dezena (carry = 1) para a próxima posição à esquerda.',
    example: 'Resultado 14 → escreve 4, carrega 1. Resultado 7 → escreve 7, carrega 0.',
  },
  {
    icon: 'GO',
    title: 'Meta desta Lição',
    body: 'Antes de partir para as multiplicações, você deve identificar vizinhos, meio-vizinhos e dígitos ímpares sem hesitar. Precisão primeiro — velocidade vem com a prática.',
    example: 'Teste: qual o meio-vizinho de 9? E de 6? Você deve responder em menos de 2 segundos.',
  },
]

function getConceptCardsForTechnique(technique: Technique): Array<{ icon: string; title: string; body: string; example: string }> {
  if (technique === 'vocabulary') return VOCAB_CARDS

  const theory = getTheory(technique)
  return [
    {
      icon: 'i',
      title: theory.title,
      body: 'Visao geral da tecnica e quando aplicar no calculo mental.',
      example: theory.example,
    },
    ...theory.rules.map((rule, idx) => ({
      icon: idx % 2 === 0 ? 'R' : '!',
      title: `Regra ${idx + 1}`,
      body: rule,
      example: theory.example,
    })),
    {
      icon: 'TIP',
      title: 'Dica Pratica',
      body: theory.tip,
      example: theory.example,
    },
  ]
}

function ConceptCard({
  cards,
  cardIndex,
  stage: _stage,
  onConfirm,
}: {
  cards: Array<{ icon: string; title: string; body: string; example: string }>
  cardIndex: number
  stage: LessonStage
  onConfirm: () => void
}) {
  const safeCards = cards.length > 0
    ? cards
    : [{ icon: 'INFO', title: 'Conceito', body: 'Conteudo em preparacao.', example: 'Continue para avancar.' }]
  const safeIndex = Math.min(cardIndex, safeCards.length - 1)
  const card = safeCards[safeIndex]
  return (
    <motion.div
      key={cardIndex}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        display: 'flex', flexDirection: 'column', gap: 20,
        padding: '28px 24px',
        background: '#12121A',
        border: '1px solid rgba(124,58,237,0.2)',
        borderRadius: 20,
        width: '100%', maxWidth: 520,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{
          fontSize: 32, width: 52, height: 52, borderRadius: 14,
          background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          {card.icon}
        </div>
        <div>
          <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#A78BFA', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4 }}>
            Conceito
          </div>
          <div style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 18, fontWeight: 700, color: '#F8F8FF' }}>
            {card.title}
          </div>
        </div>
      </div>

      <p style={{ fontSize: 15, color: '#E5E7EB', lineHeight: 1.75, margin: 0, whiteSpace: 'pre-line' }}>
        {card.body}
      </p>

      <div style={{
        background: 'rgba(124,58,237,0.07)', border: '1px solid rgba(124,58,237,0.18)',
        borderRadius: 10, padding: '12px 16px',
      }}>
        <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#A78BFA', letterSpacing: '0.12em', marginBottom: 6 }}>
          EXEMPLO
        </div>
        <pre style={{ fontFamily: '"DM Mono", monospace', fontSize: 14, color: '#F8F8FF', margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
          {card.example}
        </pre>
      </div>

      <motion.button
        style={{
          background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
          color: '#F8F8FF', border: 'none', borderRadius: 10,
          padding: '12px 20px', fontSize: 15, fontWeight: 600,
          fontFamily: '"Outfit", system-ui, sans-serif', cursor: 'pointer',
        }}
        onClick={onConfirm}
        whileHover={{ boxShadow: '0 0 20px rgba(124,58,237,0.4)' }}
        whileTap={{ scale: 0.97 }}
      >
        Entendido →
      </motion.button>
    </motion.div>
  )
}

function generateInitialExercises(technique: Technique, stage: LessonStage): GeneratedExercise[] {
  if (!supportsGeneratedExercises(technique)) {
    return []
  }

  const config: ExerciseConfig = {
    technique,
    difficulty: stage === 'speed' ? 3 : 2,
    requiresCarry: stage === 'guided' ? false : 'mixed',
    digitCount: 2,
  }

  const type = stage === 'fill_step' ? 'fill_step'
    : stage === 'guided' ? 'step_by_step'
    : stage === 'speed' ? 'speed'
    : 'full_answer'

  try {
    return generateSession(config, EXERCISES_PER_STAGE, type as GeneratedExercise['type'])
  } catch {
    // Fallback: generate one at a time
    const exs: GeneratedExercise[] = []
    const used: number[] = []
    for (let i = 0; i < EXERCISES_PER_STAGE; i++) {
      try {
        const ex = generateExercise({ ...config, excludeNumbers: used }, type as GeneratedExercise['type'])
        exs.push(ex)
        used.push(ex.operandA)
      } catch {
        break
      }
    }
    return exs
  }
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: 24,
    maxWidth: 600,
    margin: '0 auto',
    padding: '24px 16px',
    width: '100%',
  },
  progressHeader: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  stagePills: {
    display: 'flex',
    gap: 4,
    flexWrap: 'wrap',
  },
  stagePill: {
    fontSize: 12,
    fontFamily: '"DM Mono", monospace',
    color: '#9CA3AF',
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: 6,
    padding: '3px 8px',
    transition: 'all 0.2s',
  },
  stagePillDone: {
    color: '#10B981',
    background: 'rgba(16,185,129,0.08)',
    borderColor: 'rgba(16,185,129,0.2)',
  },
  stagePillActive: {
    color: '#A855F7',
    background: 'rgba(124,58,237,0.12)',
    borderColor: 'rgba(124,58,237,0.3)',
  },
  progressTrack: {
    height: 3,
    background: 'rgba(255,255,255,0.08)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #7C3AED, #A855F7)',
    borderRadius: 2,
    boxShadow: '0 0 8px rgba(124,58,237,0.5)',
  },
  content: {
    flex: 1,
  },

  // Intro
  introCard: {
    background: '#12121A',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: '32px 28px',
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  introLabel: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 12,
    color: '#A78BFA',
    letterSpacing: '0.15em',
    textTransform: 'uppercase',
  },
  introTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 26,
    fontWeight: 700,
    color: '#F8F8FF',
    margin: 0,
  },
  rulesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  ruleItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
  },
  ruleNum: {
    width: 24,
    height: 24,
    borderRadius: '50%',
    background: 'rgba(124,58,237,0.2)',
    border: '1px solid rgba(124,58,237,0.3)',
    color: '#A855F7',
    fontSize: 12,
    fontFamily: '"DM Mono", monospace',
    fontWeight: 500,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  } as React.CSSProperties,
  ruleText: {
    fontSize: 15,
    color: '#E5E7EB',
    lineHeight: 1.6,
    flex: 1,
  },
  exampleBox: {
    background: 'rgba(124,58,237,0.07)',
    border: '1px solid rgba(124,58,237,0.2)',
    borderRadius: 10,
    padding: '12px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  exampleLabel: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 12,
    color: '#A78BFA',
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
  },
  exampleText: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 14,
    color: '#F8F8FF',
    lineHeight: 1.5,
  },
  tipBox: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 8,
    padding: '10px 14px',
    background: 'rgba(245,158,11,0.06)',
    border: '1px solid rgba(245,158,11,0.15)',
    borderRadius: 8,
  },
  tipIcon: { fontSize: 14, flexShrink: 0 },
  tipText: {
    fontSize: 14,
    color: '#E5E7EB',
    fontStyle: 'italic',
    lineHeight: 1.5,
  },

  // Exercise
  exerciseWrap: {
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
    alignItems: 'center',
  },
  exerciseHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 520,
  },
  exerciseStageLabel: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 12,
    color: '#A78BFA',
    letterSpacing: '0.1em',
  },
  exerciseProgress: {
    display: 'flex',
    gap: 6,
  },
  exerciseDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: 'rgba(255,255,255,0.12)',
    transition: 'background 0.2s',
  },
  exerciseDotDone: {
    background: '#10B981',
  },
  exerciseDotActive: {
    background: '#7C3AED',
    boxShadow: '0 0 6px rgba(124,58,237,0.6)',
  },
  speedHint: {
    fontSize: 14,
    color: '#F59E0B',
    background: 'rgba(245,158,11,0.08)',
    border: '1px solid rgba(245,158,11,0.2)',
    borderRadius: 8,
    padding: '8px 14px',
    width: '100%',
    maxWidth: 520,
    textAlign: 'center',
  },
  xpCounter: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  xpLabel: {
    fontSize: 13,
    color: '#9CA3AF',
    fontFamily: '"DM Mono", monospace',
  },
  xpValue: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 16,
    fontWeight: 500,
    color: '#7C3AED',
  },

  // Complete
  completeCard: {
    background: '#12121A',
    border: '1px solid rgba(124,58,237,0.2)',
    borderRadius: 20,
    padding: '40px 28px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
    boxShadow: '0 0 40px rgba(124,58,237,0.15)',
  },
  completeStar: {
    fontSize: 56,
    color: '#F59E0B',
    textShadow: '0 0 20px rgba(245,158,11,0.6)',
    lineHeight: 1,
  },
  completeTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 28,
    fontWeight: 700,
    color: '#F8F8FF',
    margin: 0,
  },
  completeXP: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 32,
    fontWeight: 500,
    color: '#7C3AED',
    background: 'rgba(124,58,237,0.1)',
    border: '1px solid rgba(124,58,237,0.2)',
    borderRadius: 10,
    padding: '6px 24px',
  },
  perfectBadge: {
    fontSize: 14,
    color: '#10B981',
    background: 'rgba(16,185,129,0.08)',
    border: '1px solid rgba(16,185,129,0.2)',
    borderRadius: 8,
    padding: '6px 16px',
  },
  completeActions: {
    display: 'flex',
    gap: 10,
    marginTop: 8,
  },
  primaryBtn: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF',
    border: 'none',
    borderRadius: 10,
    padding: '12px 24px',
    fontSize: 15,
    fontWeight: 600,
    fontFamily: '"Outfit", system-ui, sans-serif',
    cursor: 'pointer',
    transition: 'all 0.15s',
    letterSpacing: '0.02em',
  },
  secondaryBtn: {
    background: 'rgba(255,255,255,0.05)',
    color: '#9CA3AF',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 10,
    padding: '12px 24px',
    fontSize: 15,
    fontWeight: 500,
    fontFamily: '"Outfit", system-ui, sans-serif',
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
}

