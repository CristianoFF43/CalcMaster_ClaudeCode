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
      'Percorra da direita para a esquerda, posição por posição. Sempre adicione um ZERO À ESQUERDA antes de começar.',
      'Cada posição: escreva (dígito + vizinho + carry). O VIZINHO é o dígito imediatamente à direita. O dígito mais à direita tem vizinho = 0.',
      'CARRY: se dígito + vizinho ≥ 10, escreva apenas as unidades e carregue 1 para a próxima posição. Ex: 7+5=12 → escreve 2, carry 1.',
      'PARES QUE GERAM CARRY (soma ≥ 10): 1+9, 2+8, 2+9, 3+7…3+9, 4+6…4+9, 5+5…5+9, 6+4…6+9, 7+3…7+9, 8+2…8+9, 9+1…9+9. Memorize os padrões.',
      'No leading zero (última posição): o dígito é 0. Escreva 0 + primeiro dígito original + carry. Se ≥ 10, gera mais um dígito no resultado.',
    ],
    example: 'SEM carry: 36×11 → [0]36 → 6 | 3+6=9 | 0+3=3 → 396\nCOM carry: 75×11 → [0]75 → 5 | 7+5=12→escreve 2, carry 1 | 0+7+1=8 → 825\nCARRY DUPLO: 99×11 → [0]99 → 9 | 9+9=18→escreve 8, carry 1 | 0+9+1=10→escreve 0, carry 1 | carry→1 → 1089',
    tip: 'O carry no ×11 é o mesmo carry de qualquer soma — apenas acontece mais vezes. Se você sabe somar, já sabe o ×11.',
  },
  x12: {
    title: 'Trachtenberg ×12',
    rules: [
      'Percorra da direita para a esquerda. Adicione ZERO À ESQUERDA antes de começar.',
      'Cada posição: escreva (2×dígito + vizinho + carry). O dígito mais à direita tem vizinho = 0.',
      'Se resultado ≥ 10: escreva as unidades e carregue 1 para a próxima posição.',
      'TABELA DE DOBROS — decore: 0→0 | 1→2 | 2→4 | 3→6 | 4→8 | 5→10 | 6→12 | 7→14 | 8→16 | 9→18. Qualquer dobro ≥ 10 já gera carry por si mesmo.',
      'No leading zero: o dígito é 0, então 2×0=0. Escreva 0 + primeiro dígito original + carry acumulado.',
    ],
    example: 'SEM carry: 23×12 → [0]23 → 2×3+0=6 | 2×2+3=7 | 2×0+2=2 → 276\nCOM carry: 34×12 → [0]34 → 2×4+0=8 | 2×3+4=10→escreve 0, carry 1 | 0+3+1=4 → 408\nCARRY DUPLO: 58×12 → [0]58 → 2×8=16→escreve 6, carry 1 | 2×5+8+1=19→escreve 9, carry 1 | 0+5+1=6 → 696',
    tip: '×12 = ×11 + ×1: você soma o vizinho (como no ×11) E dobra o dígito (o ×1 extra). Entendendo assim, nunca confunde.',
  },
  x6: {
    title: 'Trachtenberg ×6',
    rules: [
      'Percorra da direita para a esquerda. Adicione um ZERO À ESQUERDA antes de começar (ex: 37 → [0]37).',
      'Cada posição: DÍGITO ATUAL + metade do vizinho (arredonde para baixo). Tabela meio-vizinho: 0→0 | 1→0 | 2→1 | 3→1 | 4→2 | 5→2 | 6→3 | 7→3 | 8→4 | 9→4.',
      'Se o DÍGITO ATUAL for ímpar (1,3,5,7,9), some +5 ao resultado dessa posição.',
      'Se o total ≥ 10: escreva só as unidades e carregue 1 para a próxima posição.',
      'No leading zero (última posição): dígito=0, vizinho=primeiro dígito real. Some o carry acumulado.',
    ],
    example: 'SEM carry: 24×6 → d=4 par→4+0=4 | d=2 par→2+2=4 | lz→0+1=1 → 144\nCOM carry: 37×6 → d=7 ímpar→7+0+5=12→escreve 2,carry 1 | d=3 ímpar→3+3+5+1=12→escreve 2,carry 1 | lz→0+1+1=2 → 222\nCARRY DUPLO: 85×6 → d=5 ímpar→5+0+5=10→escreve 0,carry 1 | d=8 par→8+2+1=11→escreve 1,carry 1 | lz→0+4+1=5 → 510',
    tip: '×6 = ×5 + ×1. O "dígito atual" que você soma é exatamente o ×1 extra em relação ao ×5 — a fórmula cresce um passo de cada vez.',
  },
  x7: {
    title: 'Trachtenberg ×7',
    rules: [
      'Percorra da direita para a esquerda. Adicione um ZERO À ESQUERDA antes de começar.',
      'Cada posição: 2 × DÍGITO ATUAL + metade do vizinho (arredonde para baixo).',
      'Se o DÍGITO ATUAL for ímpar, some +5.',
      'Se o total ≥ 10: escreva só as unidades e carregue 1 para a próxima posição.',
      'ORDEM OBRIGATÓRIA: dobre o dígito PRIMEIRO, depois some meio-vizinho, depois +5 se ímpar, depois carry.',
    ],
    example: 'SEM carry: 34×7 → d=4 par→8+0=8 | d=3 ímpar→6+2+5=13→escreve 3,carry 1 | lz→0+1+1=2 → 238\nCOM carry: 56×7 → d=6 par→12+0=12→escreve 2,carry 1 | d=5 ímpar→10+3+5+1=19→escreve 9,carry 1 | lz→0+2+1=3 → 392\nCARRY DUPLO: 99×7 → d=9 ímpar→18+0+5=23→escreve 3,carry 2 | d=9 ímpar→18+4+5+2=29→escreve 9,carry 2 | lz→0+4+2=6 → 693',
    tip: '×7 = ×6 + ×1 = ×5 + ×2. Aqui o dígito é dobrado (o ×2 extra do ×5). Não confunda com ×6 onde ele entra uma vez.',
  },
  x5: {
    title: 'Trachtenberg ×5',
    rules: [
      'Percorra da direita para a esquerda. Adicione um ZERO À ESQUERDA antes de começar (ex: 36 → [0]36).',
      'Cada posição: escreva apenas a METADE DO VIZINHO (arredonde para baixo). O dígito atual NÃO entra na soma.',
      'Se o DÍGITO ATUAL for ímpar (1,3,5,7,9), some +5 ao resultado dessa posição.',
      'Se o total ≥ 10: escreva só as unidades e carregue 1 para a próxima posição.',
      'Regra fundamental: o dígito atual decide apenas o +5 — nunca entra diretamente no somatório.',
    ],
    example: 'SEM +5: 24×5 → d=4 par→half(0)=0 | d=2 par→half(4)=2 | lz→half(2)=1 → 120\nCOM +5: 36×5 → d=6 par→half(0)=0 | d=3 ímpar→half(6)+5=8 | lz→half(3)=1 → 180\nCOM carry: 78×5 → d=8 par→half(0)=0 | d=7 ímpar→half(8)+5=9 | lz→half(7)=3 → 390',
    tip: '×5 = dividir por 2 e multiplicar por 10. O dígito atual só decide o +5 — é a técnica mais contra-intuitiva do sistema Trachtenberg.',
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
      'BASE: escolha a potência de 10 mais próxima acima do número. Exemplos: 7 → base 10 | 93 → base 100 | 985 → base 1000. Sempre é 10, 100, 1000, 10000…',
      'COMPLEMENTO (desvio negativo): base − número. Quanto falta para chegar à base? 100−97=3 | 10−8=2 | 1000−994=6. O resultado é sempre positivo.',
      'VERIFICAÇÃO: número + complemento = base. Sempre. 97+3=100 ✓ | 8+2=10 ✓ | 994+6=1000 ✓. Use isso para checar seu cálculo.',
      'Para números de vários dígitos: subtraia dígito a dígito da direita para a esquerda, tomando emprestado quando necessário — exatamente como subtração normal.',
    ],
    example: 'BASE 10: 7 → base 10, complemento = 10−7 = 3\nBASE 100: 93 → base 100, complemento = 100−93 = 07 (dois dígitos!)\nBASE 1000: 985 → base 1000, complemento = 1000−985 = 015 (três dígitos!)',
    tip: 'Este conceito é a fundação do Nikhilam Multiplicação (Fase 2): dois números próximos de 100 se multiplicam usando apenas seus complementos. Domine o complemento agora.',
  },
  ekadhikena: {
    title: 'Ekadhikena — Quadrados Terminados em 5',
    rules: [
      'APLICA-SE APENAS a números terminados em 5: 15, 25, 35, 45, 55, 65, 75, 85, 95, 105…',
      'IDENTIFIQUE N: é tudo que vem ANTES do 5. Em 65: N=6. Em 35: N=3. Em 105: N=10. Em 135: N=13.',
      'PARTE ESQUERDA = N × (N+1). Multiplique N pelo seu sucessor. Ex: N=6 → 6×7=42.',
      'PARTE DIREITA = sempre 25. Não calcule — é fixo para qualquer número terminado em 5.',
      'MONTE O RESULTADO: junte esquerda e direita. 42 | 25 = 4225.',
    ],
    example: '35² → N=3 → 3×4=12 | 25 → 1225\n45² → N=4 → 4×5=20 | 25 → 2025\n65² → N=6 → 6×7=42 | 25 → 4225\n75² → N=7 → 7×8=56 | 25 → 5625\n95² → N=9 → 9×10=90 | 25 → 9025\n105² → N=10 → 10×11=110 | 25 → 11025',
    tip: '"Ekadhikena" significa "um a mais" em sânscrito. N×(N+1) é literalmente "N vezes N-mais-um". O nome descreve exatamente o que você faz.',
  },
  beejank: {
    title: 'Beejank — Raiz Digital (Verificação Védica)',
    rules: [
      'RAIZ DIGITAL (Beejank): some todos os dígitos de um número. Se o resultado tiver mais de um dígito, some novamente. Repita até sobrar 1 dígito. Ex: 784 → 7+8+4=19 → 1+9=10 → 1+0=1. Beejank(784)=1.',
      'ATALHO: descarte qualquer 9 isolado E qualquer grupo de dígitos que some 9 durante o cálculo — eles não alteram o Beejank. Ex: 972 → descarte 9 e 7+2=9 → sobra só o 0 implícito → Beejank=9 (ou 0, são equivalentes).',
      'VERIFICAÇÃO DE MULTIPLICAÇÃO: calcule Beejank(A), Beejank(B) e Beejank(resultado). Se A×B estiver correto: Beejank(A) × Beejank(B) deve ter o mesmo Beejank que Beejank(resultado).',
      'ERRO DETECTADO: se os Beejanks não batem → o resultado está ERRADO com 100% de certeza. Recalcule.',
      'LIMITAÇÃO: se os Beejanks batem → o resultado é provavelmente correto, mas não garantido (erros que preservam a raiz digital passam despercebidos — raro, mas possível).',
    ],
    example: 'Verificar 47×83=3.901:\nBeejank(47): 4+7=11 → 1+1=2\nBeejank(83): 8+3=11 → 1+1=2\n2×2=4 → Beejank(4)=4\nBeejank(3901): 3+9+0+1=13 → 1+3=4 ✓ CORRETO\n\nVerificar 47×83=3.811 (errado):\nBeejank(3811): 3+8+1+1=13 → 4 ✓ passa! (raro)\nVerificar 47×83=3.800 (errado):\nBeejank(3800): 3+8=11→2 ≠ 4 ✗ ERRO DETECTADO',
    tip: 'O Beejank não garante que a resposta está certa — mas garante que está errada quando falha. É uma ferramenta de descarte rápido, não de confirmação absoluta.',
  },
  nikhilam_mult: {
    title: 'Védica — Nikhilam Multiplicação',
    rules: [
      'Identifique a BASE = potência de 10 mais próxima dos dois fatores (10, 100, 1000…). Ex: 97 e 98 → base 100.',
      'Calcule os DESVIOS: desvio = número − base (negativo quando o número está abaixo da base). Ex: 97→−3 | 98→−2.',
      'PARTE ESQUERDA = qualquer fator + desvio do OUTRO fator. Ex: 97+(−2)=95 ou 98+(−3)=95. Ambas as ordens dão o mesmo resultado.',
      'PARTE DIREITA = desvio_A × desvio_B. Preencha com zeros à esquerda até ter tantos dígitos quanto zeros na base (base 100 → 2 dígitos). Ex: (−3)×(−2)=6 → "06".',
      'RESULTADO = parte esquerda | parte direita. Ex: 95 | 06 = 9506.',
    ],
    example: 'Base 100: 97×98 → desvios −3,−2. Esq: 97−2=95. Dir: 3×2=06 → 9506\nBase 100: 93×96 → desvios −7,−4. Esq: 93−4=89. Dir: 7×4=28 → 8928\nBase 100: 88×97 → desvios −12,−3. Esq: 88−3=85. Dir: 12×3=36 → 8536',
    tip: 'A parte esquerda é sempre "fator + desvio do outro". A parte direita é o produto dos desvios. Base 100 → 2 dígitos à direita; base 1000 → 3 dígitos.',
  },
  ekanyunena: {
    title: 'Védica — Ekanyunena (×9, ×99, ×999…)',
    rules: [
      'Identifique o MULTIPLICADOR DE NOVES: 9 (um nove), 99 (dois noves), 999 (três noves)… O número de noves define quantos dígitos tem a parte direita.',
      'PARTE ESQUERDA = fator − 1. Ex: 47×99 → esquerda = 47−1 = 46.',
      'PARTE DIREITA = complemento Nikhilam do fator para a base correspondente (10^noves). Ex: ×99 → base 100 → 100−47=53.',
      'RESULTADO = parte esquerda | parte direita. Preencha zeros se necessário. Ex: 46|53 = 4653.',
    ],
    example: '×9 (base 10): 7×9 → esq=6, dir=10−7=3 → 63\n×99 (base 100): 47×99 → esq=46, dir=100−47=53 → 4653\n×99 (base 100): 36×99 → esq=35, dir=100−36=64 → 3564\n×99 (base 100): 8×99 → esq=7, dir=100−8=92 → 792\n×999 (base 1000): 234×999 → esq=233, dir=1000−234=766 → 233766',
    tip: '"Ekanyunena" = "um a menos" em sânscrito. Esquerda é fator−1; direita é o complemento Nikhilam que você já domina. Uma técnica constrói a outra.',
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

