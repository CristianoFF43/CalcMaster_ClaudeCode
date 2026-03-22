// ============================================================
// CalcMaster — Testes unitários: Gerador de Exercícios
// Para rodar: npx vitest run tests/unit/exercise-generator.test.ts
// ============================================================

import { describe, it, expect } from 'vitest'
import {
  generateExercise,
  generateSession,
  calculateX11Steps,
  calculateX12Steps,
  calculateX6Steps,
  calculateX7Steps,
  calculateX5Steps,
  calculateX9Steps,
  calculateX8Steps,
  calculateX4Steps,
  calculateX3Steps,
} from '../../src/lib/exercise-generator'
import { validateStepAnswer, validateFullAnswer } from '../../src/lib/validators'
import type { ExerciseConfig } from '../../src/types/exercise.types'

// ─── Utilitário: reconstruir resposta a partir dos steps ───

function reconstructAnswer(steps: ReturnType<typeof calculateX11Steps>): number {
  const digits = steps.map(s => s.digit_written).reverse()
  // Remove zeros à esquerda apenas se não for o único dígito
  const str = digits.join('')
  return parseInt(str, 10)
}

// ─── ×11 ───────────────────────────────────────────────────

describe('generateExercise — ×11', () => {
  const baseConfig: ExerciseConfig = {
    technique: 'x11',
    difficulty: 2,
    requiresCarry: 'mixed',
    digitCount: 2,
  }

  it('gera números diferentes a cada chamada', () => {
    const seen = new Set<number>()
    for (let i = 0; i < 20; i++) {
      const ex = generateExercise(baseConfig)
      seen.add(ex.operandA)
    }
    // Com 20 chamadas, espera-se pelo menos 5 números únicos
    expect(seen.size).toBeGreaterThan(5)
  })

  it('calcula a resposta correta em 100% dos casos', () => {
    for (let i = 0; i < 50; i++) {
      const ex = generateExercise(baseConfig)
      expect(ex.correctAnswer).toBe(ex.operandA * 11)
    }
  })

  it('gera casos COM carry quando requiresCarry=true', () => {
    const config: ExerciseConfig = { ...baseConfig, requiresCarry: true }
    for (let i = 0; i < 20; i++) {
      const ex = generateExercise(config)
      // Com carry: algum step deve ter carry_out > 0
      expect(ex.carryPositions.length).toBeGreaterThan(0)
    }
  })

  it('gera casos SEM carry quando requiresCarry=false', () => {
    const config: ExerciseConfig = { ...baseConfig, requiresCarry: false }
    for (let i = 0; i < 20; i++) {
      const ex = generateExercise(config)
      expect(ex.carryPositions.length).toBe(0)
    }
  })

  it('não repete números da lista excludeNumbers', () => {
    const excluded = [34, 45, 23, 75, 87, 96]
    for (let i = 0; i < 30; i++) {
      const ex = generateExercise({ ...baseConfig, excludeNumbers: excluded })
      expect(excluded).not.toContain(ex.operandA)
    }
  })

  it('steps são matematicamente corretos para 75×11=825', () => {
    const steps = calculateX11Steps(75)
    // Esperado: 5, 2(carry 1), 8 → 825
    expect(steps[0].digit_written).toBe(5) // 5+0=5
    expect(steps[1].digit_written).toBe(2) // 7+5=12→2, carry 1
    expect(steps[1].carry_out).toBe(1)
    expect(steps[2].digit_written).toBe(8) // 0+7+1carry=8
    expect(reconstructAnswer(steps)).toBe(825)
  })

  it('steps são corretos para 87×11=957', () => {
    const steps = calculateX11Steps(87)
    expect(reconstructAnswer(steps)).toBe(957)
  })

  it('steps são corretos para 96×11=1056', () => {
    const steps = calculateX11Steps(96)
    expect(reconstructAnswer(steps)).toBe(1056)
  })

  it('steps são corretos para 34×11=374 (sem carry)', () => {
    const steps = calculateX11Steps(34)
    expect(steps[0].carry_out).toBe(0)
    expect(reconstructAnswer(steps)).toBe(374)
  })

  it('propagação de carry funciona com 3 dígitos (275×11=3025)', () => {
    const steps = calculateX11Steps(275)
    expect(reconstructAnswer(steps)).toBe(3025)
  })
})

// ─── ×12 ───────────────────────────────────────────────────

describe('generateExercise — ×12', () => {
  const config: ExerciseConfig = {
    technique: 'x12', difficulty: 2, requiresCarry: 'mixed', digitCount: 2
  }

  it('calcula resposta correta em 100% dos casos', () => {
    for (let i = 0; i < 50; i++) {
      const ex = generateExercise(config)
      expect(ex.correctAnswer).toBe(ex.operandA * 12)
    }
  })

  it('steps corretos para 34×12=408', () => {
    const steps = calculateX12Steps(34)
    expect(reconstructAnswer(steps)).toBe(408)
  })

  it('steps corretos para 75×12=900', () => {
    const steps = calculateX12Steps(75)
    expect(reconstructAnswer(steps)).toBe(900)
  })
})

// ─── ×6 ────────────────────────────────────────────────────

describe('generateExercise — ×6', () => {
  const config: ExerciseConfig = {
    technique: 'x6', difficulty: 2, requiresCarry: 'mixed', digitCount: 2
  }

  it('calcula resposta correta em 100% dos casos', () => {
    for (let i = 0; i < 50; i++) {
      const ex = generateExercise(config)
      expect(ex.correctAnswer).toBe(ex.operandA * 6)
    }
  })

  it('aplica +5 corretamente quando dígito é ímpar', () => {
    const steps = calculateX6Steps(37) // 3 é ímpar, 7 é ímpar
    // Posição 0: digit=7(ímpar), neighbor=3, half=1 → 7+1+5=13 → escreve 3, carry 1
    expect(steps[0].digit).toBe(7)
    expect(steps[0].isOdd).toBe(true)
    expect(steps[0].digit_written).toBe(2) // 7+1+5=13 → 3
    expect(reconstructAnswer(calculateX6Steps(37))).toBe(37 * 6)
  })

  it('NÃO aplica +5 quando dígito é par', () => {
    const steps = calculateX6Steps(24)
    // Posição 0: digit=4(par), neighbor=0 (rightmost, sem vizinho à direita),
    // halfNeighbor=0, isOdd=false → raw=4+0=4
    expect(steps[0].isOdd).toBe(false)
    expect(steps[0].raw_result).toBe(4) // digit=4, halfNeighbor=0, sem +5
    expect(reconstructAnswer(steps)).toBe(24 * 6)
  })
})

// ─── ×7 ────────────────────────────────────────────────────

describe('generateExercise — ×7', () => {
  const config: ExerciseConfig = {
    technique: 'x7', difficulty: 2, requiresCarry: 'mixed', digitCount: 2
  }

  it('calcula resposta correta em 100% dos casos', () => {
    for (let i = 0; i < 50; i++) {
      const ex = generateExercise(config)
      expect(ex.correctAnswer).toBe(ex.operandA * 7)
    }
  })

  it('dobra o dígito corretamente', () => {
    const steps = calculateX7Steps(34)
    // Posição 0: digit=4(par), neighbor=0 (rightmost, sem vizinho à direita),
    // halfNeighbor=0, isOdd=false → raw=(2×4)+0=8
    expect(steps[0].raw_result).toBe(8) // 2×4 + floor(0/2)=0 = 8
    expect(reconstructAnswer(steps)).toBe(34 * 7)
  })
})

// ─── ×5 ────────────────────────────────────────────────────

describe('generateExercise — ×5', () => {
  const config: ExerciseConfig = {
    technique: 'x5', difficulty: 2, requiresCarry: 'mixed', digitCount: 2
  }

  it('calcula resposta correta em 100% dos casos', () => {
    for (let i = 0; i < 50; i++) {
      const ex = generateExercise(config)
      expect(ex.correctAnswer).toBe(ex.operandA * 5)
    }
  })

  it('dígito NÃO entra na soma (apenas meio-vizinho)', () => {
    const steps = calculateX5Steps(34)
    // Posição 0: digit=4(par), neighbor=0 (rightmost), halfNeighbor=0, isOdd=false
    // raw = floor(0/2) = 0  (dígito 4 não entra!)
    // Espera: 34×5=170
    expect(steps[0].raw_result).toBe(0) // halfNeighbor=0, sem dígito, sem +5
    expect(reconstructAnswer(steps)).toBe(170)
  })
})

// ─── ×9 ────────────────────────────────────────────────────

describe('generateExercise — ×9', () => {
  const config: ExerciseConfig = {
    technique: 'x9', difficulty: 2, requiresCarry: 'mixed', digitCount: 2
  }

  it('calcula resposta correta em 100% dos casos', () => {
    for (let i = 0; i < 50; i++) {
      const ex = generateExercise(config)
      expect(ex.correctAnswer).toBe(ex.operandA * 9)
    }
  })

  it('usa 10-dígito para posição 0 e 9-dígito para demais', () => {
    const steps = calculateX9Steps(34)
    // Posição 0: 10-4=6
    expect(steps[0].raw_result).toBe(6)
    // Posição 1: (9-3)+4=10 → escreve 0, carry 1
    expect(steps[1].raw_result).toBe(10)
    expect(reconstructAnswer(steps)).toBe(306)
  })

  it('steps corretos para 37×9=333', () => {
    expect(reconstructAnswer(calculateX9Steps(37))).toBe(333)
  })
})

// ─── ×8 ────────────────────────────────────────────────────

describe('generateExercise — ×8', () => {
  const config: ExerciseConfig = {
    technique: 'x8', difficulty: 2, requiresCarry: 'mixed', digitCount: 2
  }

  it('calcula resposta correta em 100% dos casos', () => {
    for (let i = 0; i < 50; i++) {
      const ex = generateExercise(config)
      expect(ex.correctAnswer).toBe(ex.operandA * 8)
    }
  })

  it('usa (10-d)×2 para posição 0', () => {
    const steps = calculateX8Steps(34)
    // Posição 0: (10-4)×2=12 → escreve 2, carry 1
    expect(steps[0].raw_result).toBe(12)
    expect(steps[0].digit_written).toBe(2)
    expect(steps[0].carry_out).toBe(1)
    expect(reconstructAnswer(steps)).toBe(272)
  })
})

// ─── ×4 ────────────────────────────────────────────────────

describe('generateExercise — ×4', () => {
  const config: ExerciseConfig = {
    technique: 'x4', difficulty: 2, requiresCarry: 'mixed', digitCount: 2
  }

  it('calcula resposta correta em 100% dos casos', () => {
    for (let i = 0; i < 50; i++) {
      const ex = generateExercise(config)
      expect(ex.correctAnswer).toBe(ex.operandA * 4)
    }
  })

  it('steps corretos para 37×4=148', () => {
    expect(reconstructAnswer(calculateX4Steps(37))).toBe(148)
  })
})

// ─── ×3 ────────────────────────────────────────────────────

describe('generateExercise — ×3', () => {
  const config: ExerciseConfig = {
    technique: 'x3', difficulty: 2, requiresCarry: 'mixed', digitCount: 2
  }

  it('calcula resposta correta em 100% dos casos', () => {
    for (let i = 0; i < 50; i++) {
      const ex = generateExercise(config)
      expect(ex.correctAnswer).toBe(ex.operandA * 3)
    }
  })

  it('steps corretos para 34×3=102', () => {
    expect(reconstructAnswer(calculateX3Steps(34))).toBe(102)
  })

  it('steps corretos para 78×3=234', () => {
    expect(reconstructAnswer(calculateX3Steps(78))).toBe(234)
  })
})

// ─── generateSession ───────────────────────────────────────

describe('generateSession', () => {
  it('gera exatamente N exercícios', () => {
    const session = generateSession(
      { technique: 'x11', difficulty: 2, requiresCarry: 'mixed', digitCount: 2 },
      8
    )
    expect(session.length).toBe(8)
  })

  it('não repete operandos na mesma sessão', () => {
    const session = generateSession(
      { technique: 'x11', difficulty: 2, requiresCarry: 'mixed', digitCount: 2 },
      10
    )
    const nums = session.map(e => e.operandA)
    const unique = new Set(nums)
    expect(unique.size).toBe(nums.length)
  })

  it('todos os exercícios têm resposta matematicamente correta', () => {
    const session = generateSession(
      { technique: 'x12', difficulty: 3, requiresCarry: 'mixed', digitCount: 2 },
      10
    )
    session.forEach(ex => {
      expect(ex.correctAnswer).toBe(ex.operandA * ex.operandB)
    })
  })
})

// ─── validateStepAnswer ────────────────────────────────────

describe('validateStepAnswer', () => {
  it('retorna isCorrect=true para resposta correta', () => {
    const steps = calculateX11Steps(75)
    const result = validateStepAnswer(steps[0].digit_written, steps[0], 'x11')
    expect(result.isCorrect).toBe(true)
  })

  it('identifica erro de carry esquecido no ×11', () => {
    const steps = calculateX11Steps(75)
    // Passo 1: 7+5=12 → escreve 2. Se usuário responde 12 (não reduziu), detecta erro
    const step1 = steps[1]
    expect(step1.carry_out).toBe(1)
    const result = validateStepAnswer(step1.raw_result, step1, 'x11')
    expect(result.isCorrect).toBe(false)
    expect(result.errorExplanation).toContain('último dígito')
  })

  it('identifica carry ignorado no passo seguinte do ×11', () => {
    const steps = calculateX11Steps(75)
    // Passo 2: deve ser 0+7+1(carry)=8. Se usuário dá 7 (ignora carry), detecta.
    const step2 = steps[2]
    expect(step2.carry_in).toBe(1)
    const result = validateStepAnswer(step2.digit + step2.neighbor, step2, 'x11')
    expect(result.isCorrect).toBe(false)
    expect(result.errorExplanation).toContain('carry')
  })

  it('identifica +5 esquecido no ×6 quando dígito é ímpar', () => {
    const steps = calculateX6Steps(37)
    const step0 = steps[0] // digit=7(ímpar)
    // Usuário esquece +5: responde 7 + floor(3/2) = 7+1=8 em vez de 13→3
    const wrongAnswer = step0.digit + step0.halfNeighbor + step0.carry_in
    const result = validateStepAnswer(wrongAnswer, step0, 'x6')
    expect(result.isCorrect).toBe(false)
    expect(result.errorExplanation).toContain('ímpar')
    expect(result.errorExplanation).toContain('+5')
  })

  it('detecta +5 aplicado indevidamente quando dígito é par no ×6', () => {
    const steps = calculateX6Steps(24)
    const step0 = steps[0] // digit=4(par)
    // Usuário soma +5 indevidamente
    const wrongAnswer = step0.digit + step0.halfNeighbor + 5
    const result = validateStepAnswer(wrongAnswer, step0, 'x6')
    expect(result.isCorrect).toBe(false)
    expect(result.errorExplanation).toContain('PAR')
  })

  it('detecta uso de 10-dígito em posição do meio no ×9', () => {
    const steps = calculateX9Steps(34)
    const step1 = steps[1] // posição do meio
    // Usuário usa 10-dígito em vez de 9-dígito
    const wrongAnswer = (10 - step1.digit) + step1.neighbor + step1.carry_in
    const result = validateStepAnswer(wrongAnswer, step1, 'x9')
    expect(result.isCorrect).toBe(false)
    expect(result.errorExplanation).toContain('9 − dígito')
  })

  it('retorna explicação NÃO-genérica (contém o dígito real)', () => {
    const steps = calculateX11Steps(87)
    const result = validateStepAnswer(0, steps[0], 'x11')
    expect(result.isCorrect).toBe(false)
    // A explicação deve mencionar os valores reais do exercício
    expect(result.errorExplanation).toMatch(/\d/)
  })
})

// ─── validateFullAnswer ────────────────────────────────────

describe('validateFullAnswer', () => {
  it('retorna isCorrect=true para resposta correta', () => {
    const result = validateFullAnswer(825, 825, 75, 11, 'x11')
    expect(result.isCorrect).toBe(true)
  })

  it('detecta inversão de dígitos (processou da esquerda)', () => {
    // 75×11=825, se usuário diz 528 (invertido)
    const result = validateFullAnswer(528, 825, 75, 11, 'x11')
    expect(result.isCorrect).toBe(false)
    // Mensagem usa maiúsculas: "SEMPRE da DIREITA para a ESQUERDA"
    expect(result.errorExplanation).toMatch(/direita|DIREITA/i)
  })

  it('retorna resposta correta no campo correctAnswer', () => {
    const result = validateFullAnswer(0, 374, 34, 11, 'x11')
    expect(result.correctAnswer).toBe(374)
  })
})
