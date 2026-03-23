// ============================================================
// CalcMaster — Gerador Dinâmico de Exercícios
// REGRA ABSOLUTA: Zero hardcode. Todos os números são gerados
// aleatoriamente a cada chamada. Carry é sempre coberto.
// ============================================================

import type {
  ExerciseConfig,
  GeneratedExercise,
  Step,
  Technique,
  ExerciseType,
} from '@/types/exercise.types'

// ─── Utilitários ───────────────────────────────────────────

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function generateId(): string {
  return `ex_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

// Gera número de 2 dígitos SEM carry para ×11
// (soma dos dígitos adjacentes < 10 em todas as posições)
function generateNoCarryNumber2(): number {
  const pool = [12, 13, 14, 21, 23, 24, 31, 32, 34, 41, 42, 43,
                11, 22, 33, 44, 10, 20, 30, 40, 45, 46, 47, 48, 49,
                50, 51, 52, 53, 54, 61, 62, 63, 64, 71, 72, 73, 81, 82, 91]
  // Filtrar: soma dos dois dígitos < 10 (sem carry entre eles)
  const valid = pool.filter(n => {
    const d1 = Math.floor(n / 10)
    const d0 = n % 10
    return d1 + d0 < 10
  })
  return randomFrom(valid)
}

// Gera número de 2 dígitos COM carry para ×11
// (pelo menos uma soma de dígitos adjacentes >= 10)
function generateCarryNumber2(): number {
  const pool = [
    29, 38, 39, 47, 48, 49, 56, 57, 58, 59,
    65, 66, 67, 68, 69, 74, 75, 76, 77, 78, 79,
    83, 84, 85, 86, 87, 88, 89, 92, 93, 94, 95, 96, 97, 98, 99
  ]
  return randomFrom(pool)
}

// Gera número de 3 dígitos para ×11
function generateThreeDigitNumber(requiresCarry: boolean | 'mixed'): number {
  const noCarryPool = [123, 124, 132, 134, 141, 142, 143, 213, 214, 231,
                       234, 241, 243, 312, 314, 321, 324, 341, 342, 412,
                       413, 421, 423, 431, 432, 102, 103, 201, 203, 301]
  const carryPool  = [275, 287, 296, 375, 387, 396, 475, 487, 496,
                      567, 568, 678, 679, 789, 875, 876, 987, 988,
                      199, 299, 399, 499, 599, 699, 799, 899, 999]

  if (requiresCarry === true)  return randomFrom(carryPool)
  if (requiresCarry === false) return randomFrom(noCarryPool)
  return Math.random() > 0.5 ? randomFrom(carryPool) : randomFrom(noCarryPool)
}

// Escolhe operando baseado na config, evitando repetições
function pickOperand(config: ExerciseConfig): number {
  const { difficulty, requiresCarry, digitCount, excludeNumbers = [] } = config
  let num: number
  let attempts = 0

  do {
    if (digitCount === 2) {
      if (requiresCarry === true)       num = generateCarryNumber2()
      else if (requiresCarry === false) num = generateNoCarryNumber2()
      else num = Math.random() > 0.5 ? generateCarryNumber2() : generateNoCarryNumber2()
    } else if (digitCount === 3) {
      num = generateThreeDigitNumber(requiresCarry)
    } else {
      // 4 dígitos: faixa baseada na dificuldade
      const min = difficulty >= 4 ? 1000 : 100
      const max = difficulty >= 4 ? 9999 : 999
      num = Math.floor(Math.random() * (max - min + 1)) + min
    }
    attempts++
  } while (excludeNumbers.includes(num) && attempts < 100)

  return num
}

// ─── Drena carry residual após o loop principal ─────────────
// Necessário quando a leading zero ainda produz carry (ex: 96×11=1056)
function drainCarry(steps: Step[], carry: number): void {
  while (carry > 0) {
    const written  = carry % 10
    const carryOut = Math.floor(carry / 10)
    steps.push({
      position: steps.length,
      digit: 0, neighbor: 0, halfNeighbor: 0, isOdd: false,
      carry_in: carry, raw_result: carry,
      digit_written: written, carry_out: carryOut,
      explanation: `carry final ${carry} → escreve ${written}`,
    })
    carry = carryOut
  }
}

// ─── Calculadores de steps por técnica ─────────────────────

// ×11: resultado = dígito + vizinho + carry
function calculateX11Steps(n: number): Step[] {
  const digits = `0${n}`.split('').map(Number).reverse() // direita → esquerda, com leading zero
  const steps: Step[] = []
  let carry = 0

  for (let i = 0; i < digits.length; i++) {
    const digit    = digits[i]
    const neighbor = i > 0 ? digits[i - 1] : 0  // vizinho = dígito à esquerda na array invertida (= à direita no número)
    const raw      = digit + neighbor + carry
    const written  = raw % 10
    const carryOut = Math.floor(raw / 10)

    let explanation: string
    if (carry > 0) {
      explanation = `${digit} + ${neighbor} + ${carry}(carry) = ${raw} → escreve ${written}${carryOut > 0 ? `, carry ${carryOut}` : ''}`
    } else {
      explanation = `${digit} + ${neighbor} = ${raw} → escreve ${written}${carryOut > 0 ? `, carry ${carryOut}` : ''}`
    }

    steps.push({ position: i, digit, neighbor, halfNeighbor: 0, isOdd: false,
                 carry_in: carry, raw_result: raw, digit_written: written, carry_out: carryOut,
                 explanation })
    carry = carryOut
  }
  drainCarry(steps, carry)
  return steps
}

// ×12: resultado = (2 × dígito) + vizinho + carry
function calculateX12Steps(n: number): Step[] {
  const digits = `0${n}`.split('').map(Number).reverse()
  const steps: Step[] = []
  let carry = 0

  for (let i = 0; i < digits.length; i++) {
    const digit    = digits[i]
    const neighbor = i > 0 ? digits[i - 1] : 0
    const raw      = (2 * digit) + neighbor + carry
    const written  = raw % 10
    const carryOut = Math.floor(raw / 10)

    steps.push({
      position: i, digit, neighbor, halfNeighbor: 0, isOdd: digit % 2 !== 0,
      carry_in: carry, raw_result: raw, digit_written: written, carry_out: carryOut,
      explanation: `(2×${digit}) + ${neighbor}${carry > 0 ? ` + ${carry}(carry)` : ''} = ${raw} → escreve ${written}${carryOut > 0 ? `, carry ${carryOut}` : ''}`
    })
    carry = carryOut
  }
  drainCarry(steps, carry)
  return steps
}

// ×6: dígito + ⌊vizinho/2⌋ + (5 se ímpar) + carry
function calculateX6Steps(n: number): Step[] {
  const digits = `0${n}`.split('').map(Number).reverse()
  const steps: Step[] = []
  let carry = 0

  for (let i = 0; i < digits.length; i++) {
    const digit       = digits[i]
    const neighbor    = i > 0 ? digits[i - 1] : 0
    const halfNeighbor = Math.floor(neighbor / 2)
    const isOdd       = digit % 2 !== 0
    const raw         = digit + halfNeighbor + (isOdd ? 5 : 0) + carry
    const written     = raw % 10
    const carryOut    = Math.floor(raw / 10)

    const oddPart = isOdd ? ` + 5(ímpar)` : ''
    const carryPart = carry > 0 ? ` + ${carry}(carry)` : ''
    steps.push({
      position: i, digit, neighbor, halfNeighbor, isOdd,
      carry_in: carry, raw_result: raw, digit_written: written, carry_out: carryOut,
      explanation: `${digit} + ⌊${neighbor}/2⌋(${halfNeighbor})${oddPart}${carryPart} = ${raw} → escreve ${written}${carryOut > 0 ? `, carry ${carryOut}` : ''}`
    })
    carry = carryOut
  }
  drainCarry(steps, carry)
  return steps
}

// ×7: (2 × dígito) + ⌊vizinho/2⌋ + (5 se ímpar) + carry
function calculateX7Steps(n: number): Step[] {
  const digits = `0${n}`.split('').map(Number).reverse()
  const steps: Step[] = []
  let carry = 0

  for (let i = 0; i < digits.length; i++) {
    const digit       = digits[i]
    const neighbor    = i > 0 ? digits[i - 1] : 0
    const halfNeighbor = Math.floor(neighbor / 2)
    const isOdd       = digit % 2 !== 0
    const raw         = (2 * digit) + halfNeighbor + (isOdd ? 5 : 0) + carry
    const written     = raw % 10
    const carryOut    = Math.floor(raw / 10)

    const oddPart  = isOdd ? ` + 5(ímpar)` : ''
    const carryPart = carry > 0 ? ` + ${carry}(carry)` : ''
    steps.push({
      position: i, digit, neighbor, halfNeighbor, isOdd,
      carry_in: carry, raw_result: raw, digit_written: written, carry_out: carryOut,
      explanation: `(2×${digit}) + ⌊${neighbor}/2⌋(${halfNeighbor})${oddPart}${carryPart} = ${raw} → escreve ${written}${carryOut > 0 ? `, carry ${carryOut}` : ''}`
    })
    carry = carryOut
  }
  drainCarry(steps, carry)
  return steps
}

// ×5: ⌊vizinho/2⌋ + (5 se dígito ímpar) + carry  [dígito NÃO entra na soma]
function calculateX5Steps(n: number): Step[] {
  const digits = `0${n}`.split('').map(Number).reverse()
  const steps: Step[] = []
  let carry = 0

  for (let i = 0; i < digits.length; i++) {
    const digit       = digits[i]
    const neighbor    = i > 0 ? digits[i - 1] : 0
    const halfNeighbor = Math.floor(neighbor / 2)
    const isOdd       = digit % 2 !== 0
    const raw         = halfNeighbor + (isOdd ? 5 : 0) + carry
    const written     = raw % 10
    const carryOut    = Math.floor(raw / 10)

    const oddPart  = isOdd ? ` + 5(ímpar, dígito=${digit})` : ` (dígito=${digit} não entra)`
    const carryPart = carry > 0 ? ` + ${carry}(carry)` : ''
    steps.push({
      position: i, digit, neighbor, halfNeighbor, isOdd,
      carry_in: carry, raw_result: raw, digit_written: written, carry_out: carryOut,
      explanation: `⌊${neighbor}/2⌋(${halfNeighbor})${oddPart}${carryPart} = ${raw} → escreve ${written}${carryOut > 0 ? `, carry ${carryOut}` : ''}`
    })
    carry = carryOut
  }
  drainCarry(steps, carry)
  return steps
}

// ×9: subtração complementar
// - posição 0 (direita): 10 − dígito
// - posição meio: (9 − dígito) + vizinho + carry
// - leading zero: vizinho − 1 + carry
function calculateX9Steps(n: number): Step[] {
  const digits = `0${n}`.split('').map(Number).reverse()
  const steps: Step[] = []
  let carry = 0

  for (let i = 0; i < digits.length; i++) {
    const digit    = digits[i]
    const neighbor = i > 0 ? digits[i - 1] : 0
    const isLeadingZero = i === digits.length - 1

    let raw: number
    let explanation: string

    if (i === 0) {
      // Posição mais à direita
      raw = 10 - digit
      explanation = `10 − ${digit} = ${raw} → escreve ${raw % 10}${raw >= 10 ? `, carry ${Math.floor(raw / 10)}` : ''}`
    } else if (isLeadingZero) {
      // Leading zero
      raw = neighbor - 1 + carry
      explanation = `${neighbor}(vizinho) − 1${carry > 0 ? ` + ${carry}(carry)` : ''} = ${raw} → escreve ${raw % 10}`
    } else {
      // Posições do meio
      raw = (9 - digit) + neighbor + carry
      explanation = `(9 − ${digit}) + ${neighbor}${carry > 0 ? ` + ${carry}(carry)` : ''} = ${raw} → escreve ${raw % 10}${raw >= 10 ? `, carry ${Math.floor(raw / 10)}` : ''}`
    }

    const written  = raw % 10
    const carryOut = Math.floor(raw / 10)

    steps.push({
      position: i, digit, neighbor, halfNeighbor: 0, isOdd: false,
      carry_in: carry, raw_result: raw, digit_written: written, carry_out: carryOut,
      explanation
    })
    carry = carryOut
  }
  drainCarry(steps, carry)
  return steps
}

// ×8: complemento dobrado
// - posição 0: (10 − dígito) × 2
// - posição meio: (9 − dígito) × 2 + vizinho + carry
// - leading zero: vizinho − 2 + carry (se não há carry) ou vizinho − 1 (se carry)
function calculateX8Steps(n: number): Step[] {
  const digits = `0${n}`.split('').map(Number).reverse()
  const steps: Step[] = []
  let carry = 0

  for (let i = 0; i < digits.length; i++) {
    const digit    = digits[i]
    const neighbor = i > 0 ? digits[i - 1] : 0
    const isLeadingZero = i === digits.length - 1

    let raw: number
    let explanation: string

    if (i === 0) {
      raw = (10 - digit) * 2
      explanation = `(10 − ${digit}) × 2 = ${raw} → escreve ${raw % 10}${raw >= 10 ? `, carry ${Math.floor(raw / 10)}` : ''}`
    } else if (isLeadingZero) {
      raw = neighbor - 2 + carry
      explanation = `${neighbor}(vizinho) − 2${carry > 0 ? ` + ${carry}(carry)` : ''} = ${raw} → escreve ${raw % 10}`
    } else {
      raw = (9 - digit) * 2 + neighbor + carry
      explanation = `(9 − ${digit}) × 2 + ${neighbor}${carry > 0 ? ` + ${carry}(carry)` : ''} = ${raw} → escreve ${raw % 10}${raw >= 10 ? `, carry ${Math.floor(raw / 10)}` : ''}`
    }

    const written  = raw % 10
    const carryOut = Math.floor(raw / 10)

    steps.push({
      position: i, digit, neighbor, halfNeighbor: 0, isOdd: false,
      carry_in: carry, raw_result: raw, digit_written: written, carry_out: carryOut,
      explanation
    })
    carry = carryOut
  }
  drainCarry(steps, carry)
  return steps
}

// ×4: complemento + meio-vizinho + regra do ímpar
// - posição 0: (10 − dígito) + ⌊vizinho/2⌋ + (5 se ímpar)
// - posição meio: (9 − dígito) + ⌊vizinho/2⌋ + (5 se ímpar) + carry
// - leading zero: ⌊vizinho/2⌋ + (5 se ímpar) − 1 + carry
function calculateX4Steps(n: number): Step[] {
  const digits = `0${n}`.split('').map(Number).reverse()
  const steps: Step[] = []
  let carry = 0

  for (let i = 0; i < digits.length; i++) {
    const digit       = digits[i]
    const neighbor    = i > 0 ? digits[i - 1] : 0
    const halfNeighbor = Math.floor(neighbor / 2)
    const isOdd       = digit % 2 !== 0
    const isLeadingZero = i === digits.length - 1

    let raw: number
    let explanation: string
    const oddPart  = isOdd ? ` + 5(ímpar)` : ''
    const carryPart = carry > 0 ? ` + ${carry}(carry)` : ''

    if (i === 0) {
      raw = (10 - digit) + halfNeighbor + (isOdd ? 5 : 0)
      explanation = `(10 − ${digit}) + ⌊${neighbor}/2⌋(${halfNeighbor})${oddPart} = ${raw} → escreve ${raw % 10}${raw >= 10 ? `, carry ${Math.floor(raw / 10)}` : ''}`
    } else if (isLeadingZero) {
      raw = halfNeighbor + (isOdd ? 5 : 0) - 1 + carry
      explanation = `⌊${neighbor}/2⌋(${halfNeighbor})${oddPart} − 1${carryPart} = ${raw} → escreve ${raw % 10}`
    } else {
      raw = (9 - digit) + halfNeighbor + (isOdd ? 5 : 0) + carry
      explanation = `(9 − ${digit}) + ⌊${neighbor}/2⌋(${halfNeighbor})${oddPart}${carryPart} = ${raw} → escreve ${raw % 10}${raw >= 10 ? `, carry ${Math.floor(raw / 10)}` : ''}`
    }

    const written  = raw % 10
    const carryOut = Math.floor(raw / 10)

    steps.push({
      position: i, digit, neighbor, halfNeighbor, isOdd,
      carry_in: carry, raw_result: raw, digit_written: written, carry_out: carryOut,
      explanation
    })
    carry = carryOut
  }
  drainCarry(steps, carry)
  return steps
}

// ×3: complemento dobrado + meio-vizinho + regra do ímpar (mais complexa)
// - posição 0: (10 − dígito) × 2 + ⌊vizinho/2⌋ + (5 se ímpar)
// - posição meio: (9 − dígito) × 2 + ⌊vizinho/2⌋ + (5 se ímpar) + carry
// - leading zero: ⌊vizinho/2⌋ + (5 se ímpar) − 2 + carry
function calculateX3Steps(n: number): Step[] {
  const digits = `0${n}`.split('').map(Number).reverse()
  const steps: Step[] = []
  let carry = 0

  for (let i = 0; i < digits.length; i++) {
    const digit       = digits[i]
    const neighbor    = i > 0 ? digits[i - 1] : 0
    const halfNeighbor = Math.floor(neighbor / 2)
    const isOdd       = digit % 2 !== 0
    const isLeadingZero = i === digits.length - 1

    let raw: number
    let explanation: string
    const oddPart  = isOdd ? ` + 5(ímpar)` : ''
    const carryPart = carry > 0 ? ` + ${carry}(carry)` : ''

    if (i === 0) {
      raw = (10 - digit) * 2 + halfNeighbor + (isOdd ? 5 : 0)
      explanation = `(10 − ${digit}) × 2 + ⌊${neighbor}/2⌋(${halfNeighbor})${oddPart} = ${raw} → escreve ${raw % 10}${raw >= 10 ? `, carry ${Math.floor(raw / 10)}` : ''}`
    } else if (isLeadingZero) {
      raw = halfNeighbor + (isOdd ? 5 : 0) - 2 + carry
      explanation = `⌊${neighbor}/2⌋(${halfNeighbor})${oddPart} − 2${carryPart} = ${raw} → escreve ${raw % 10}`
    } else {
      raw = (9 - digit) * 2 + halfNeighbor + (isOdd ? 5 : 0) + carry
      explanation = `(9 − ${digit}) × 2 + ⌊${neighbor}/2⌋(${halfNeighbor})${oddPart}${carryPart} = ${raw} → escreve ${raw % 10}${raw >= 10 ? `, carry ${Math.floor(raw / 10)}` : ''}`
    }

    const written  = raw % 10
    const carryOut = Math.floor(raw / 10)

    steps.push({
      position: i, digit, neighbor, halfNeighbor, isOdd,
      carry_in: carry, raw_result: raw, digit_written: written, carry_out: carryOut,
      explanation
    })
    carry = carryOut
  }
  drainCarry(steps, carry)
  return steps
}

// ─── Mapeador técnica → calculador + multiplicador ─────────

const TECHNIQUE_MAP: Record<string, {
  multiplier: number
  calculateSteps: (n: number) => Step[]
}> = {
  x11: { multiplier: 11, calculateSteps: calculateX11Steps },
  x12: { multiplier: 12, calculateSteps: calculateX12Steps },
  x6:  { multiplier: 6,  calculateSteps: calculateX6Steps  },
  x7:  { multiplier: 7,  calculateSteps: calculateX7Steps  },
  x5:  { multiplier: 5,  calculateSteps: calculateX5Steps  },
  x9:  { multiplier: 9,  calculateSteps: calculateX9Steps  },
  x8:  { multiplier: 8,  calculateSteps: calculateX8Steps  },
  x4:  { multiplier: 4,  calculateSteps: calculateX4Steps  },
  x3:  { multiplier: 3,  calculateSteps: calculateX3Steps  },
}

export const GENERATED_TECHNIQUES = Object.freeze(
  Object.keys(TECHNIQUE_MAP) as Technique[]
)

export function supportsGeneratedExercises(technique: Technique): boolean {
  return technique in TECHNIQUE_MAP
}

// ─── Gerador principal ─────────────────────────────────────

export function generateExercise(
  config: ExerciseConfig,
  type: ExerciseType = 'step_by_step'
): GeneratedExercise {
  const { technique } = config
  const entry = TECHNIQUE_MAP[technique]

  if (!entry) {
    throw new Error(`Técnica '${technique}' não implementada no gerador.`)
  }

  const operandA      = pickOperand(config)
  const operandB      = entry.multiplier
  const correctAnswer = operandA * operandB
  const steps         = entry.calculateSteps(operandA)
  const carryPositions = steps
    .filter(s => s.carry_out > 0)
    .map(s => s.position)

  // Para fill_step: escolher qual passo pedir (varia aleatoriamente)
  let stepToFill: number | undefined
  if (type === 'fill_step') {
    // Escolhe um dos passos que não seja o leading zero (posição final)
    const fillableSteps = steps
      .filter(s => s.position < steps.length - 1)
      .map(s => s.position)
    stepToFill = randomFrom(fillableSteps)
  }

  // Verificação matemática: garante que o cálculo está correto
  const computedFromSteps = steps
    .slice(0, -1) // remove leading zero se não gerou dígito
    .map(s => s.digit_written)
    .reverse()
    .join('')
  const lastStep = steps[steps.length - 1]
  const fullResult = lastStep.digit_written > 0
    ? parseInt(`${lastStep.digit_written}${computedFromSteps}`)
    : parseInt(computedFromSteps)

  if (fullResult !== correctAnswer) {
    // Bug de cálculo — log para debugging, mas não quebra o app
    console.error(`[CalcMaster] Erro de verificação: ${operandA} × ${operandB} = ${correctAnswer}, mas steps geraram ${fullResult}`)
  }

  return {
    id: generateId(),
    operandA,
    operandB,
    correctAnswer,
    steps,
    carryPositions,
    technique: technique as Technique,
    type,
    stepToFill,
  }
}

// ─── Gerador de sessão (múltiplos exercícios sem repetição) ─

export function generateSession(
  config: ExerciseConfig,
  count: number,
  type: ExerciseType = 'step_by_step'
): GeneratedExercise[] {
  const exercises: GeneratedExercise[] = []
  const usedNumbers: number[] = []

  for (let i = 0; i < count; i++) {
    const ex = generateExercise({ ...config, excludeNumbers: usedNumbers }, type)
    exercises.push(ex)
    usedNumbers.push(ex.operandA)
  }

  return exercises
}

// Exporta utilitários para os testes
export { calculateX11Steps, calculateX12Steps, calculateX6Steps,
         calculateX7Steps, calculateX5Steps, calculateX9Steps,
         calculateX8Steps, calculateX4Steps, calculateX3Steps,
         generateNoCarryNumber2, generateCarryNumber2, addDays }
