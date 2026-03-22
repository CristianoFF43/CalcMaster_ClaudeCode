// Tipos do gerador dinâmico de exercícios

export type Technique =
  | 'x11' | 'x12' | 'x6' | 'x7' | 'x5' | 'x9' | 'x8' | 'x4' | 'x3'
  | 'nikhilam_complement' | 'ekadhikena' | 'ekanyunena'
  | 'nikhilam_mult' | 'urdhva_2x2' | 'yaavadunam' | 'beejank'
  | 'vocabulary' | 'technique_pick' | 'nikhilam_above' | 'nikhilam_mixed'
  | 'urdhva_3x3' | 'two_hand' | 'fast_add' | 'division' | 'applications'

export type ExerciseType =
  | 'step_by_step'
  | 'fill_step'
  | 'full_answer'
  | 'technique_pick'
  | 'speed'

export interface ExerciseConfig {
  technique: Technique
  difficulty: 1 | 2 | 3 | 4 | 5
  requiresCarry: boolean | 'mixed'
  digitCount: 2 | 3 | 4
  excludeNumbers?: number[]
  stepToFill?: number  // para fill_step: qual passo pedir
}

export interface Step {
  position: number        // posição da direita para esquerda (0-indexed)
  digit: number
  neighbor: number
  halfNeighbor: number
  isOdd: boolean
  carry_in: number
  raw_result: number
  digit_written: number   // dígito que vai para o resultado final
  carry_out: number
  explanation: string     // "7 + 3 = 10 → escreve 0, carry 1"
}

export interface GeneratedExercise {
  id: string              // UUID gerado localmente para identificar na sessão
  operandA: number
  operandB: number
  correctAnswer: number
  steps: Step[]
  carryPositions: number[]
  technique: Technique
  type: ExerciseType
  stepToFill?: number     // para fill_step
}

export interface ValidationResult {
  isCorrect: boolean
  correctAnswer: number
  errorStep?: number
  errorExplanation?: string
  hint?: string
}

export interface SessionState {
  usedNumbers: number[]
  correctCount: number
  totalCount: number
  startTime: number
  exerciseHistory: Array<{
    exercise: GeneratedExercise
    userAnswer: number
    isCorrect: boolean
    timeMs: number
  }>
}
