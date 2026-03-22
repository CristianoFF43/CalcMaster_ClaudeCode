// ============================================================
// CalcMaster — Validadores de Respostas
// Feedback SEMPRE específico — nunca genérico.
// ============================================================

import type { Step, ValidationResult } from '@/types/exercise.types'

// ─── Validador por passo ────────────────────────────────────

export function validateStepAnswer(
  userAnswer: number,
  step: Step,
  technique: string
): ValidationResult {
  if (userAnswer === step.digit_written) {
    return { isCorrect: true, correctAnswer: step.digit_written }
  }

  let errorExplanation = ''

  // ── Erros específicos por técnica ──

  // Família ×11 / ×12: carry e dobramento
  if (technique === 'x11') {
    if (userAnswer === step.raw_result && step.carry_out > 0) {
      errorExplanation = `O resultado ${step.raw_result} está certo, mas quando a soma passa de 9 você deve escrever só o último dígito (${step.digit_written}) e carregar ${step.carry_out} para o próximo passo.`
    } else if (step.carry_in > 0 && userAnswer === step.digit + step.neighbor) {
      errorExplanation = `Você calculou ${step.digit} + ${step.neighbor} = ${step.digit + step.neighbor} corretamente, mas esqueceu de somar o carry de ${step.carry_in}. O resultado correto é ${step.raw_result} → escreve ${step.digit_written}.`
    } else if (userAnswer === step.neighbor && step.digit === 0) {
      errorExplanation = `Este é o leading zero — o dígito atual é 0, então o resultado é apenas o vizinho (${step.neighbor}) mais o carry (${step.carry_in}). Resposta correta: ${step.digit_written}.`
    } else {
      errorExplanation = `Para ×11 nesta posição: ${step.digit} (dígito) + ${step.neighbor} (vizinho)${step.carry_in > 0 ? ` + ${step.carry_in} (carry)` : ''} = ${step.raw_result} → escreve ${step.digit_written}.`
    }
  }

  else if (technique === 'x12') {
    const doubled = 2 * step.digit
    if (userAnswer === step.digit + step.neighbor + step.carry_in) {
      errorExplanation = `No ×12 você deve DOBRAR o dígito primeiro: (2×${step.digit}) + ${step.neighbor}${step.carry_in > 0 ? ` + ${step.carry_in}(carry)` : ''} = ${step.raw_result} → escreve ${step.digit_written}. Não some o dígito diretamente.`
    } else if (userAnswer === doubled) {
      errorExplanation = `Você calculou 2×${step.digit}=${doubled} corretamente, mas esqueceu de somar o vizinho (${step.neighbor})${step.carry_in > 0 ? ` e o carry (${step.carry_in})` : ''}. Resultado correto: ${step.raw_result} → escreve ${step.digit_written}.`
    } else if (step.carry_in > 0 && userAnswer === doubled + step.neighbor) {
      errorExplanation = `Calculou certo até aqui (2×${step.digit} + ${step.neighbor} = ${doubled + step.neighbor}), mas esqueceu o carry de ${step.carry_in}. Resultado: ${step.raw_result} → escreve ${step.digit_written}.`
    } else {
      errorExplanation = `Para ×12: (2×${step.digit}) + ${step.neighbor}${step.carry_in > 0 ? ` + ${step.carry_in}(carry)` : ''} = ${step.raw_result} → escreve ${step.digit_written}.`
    }
  }

  // Família meio-vizinho: ×6, ×7, ×5
  else if (technique === 'x6') {
    if (step.isOdd && userAnswer === step.digit + step.halfNeighbor + step.carry_in) {
      errorExplanation = `O dígito ${step.digit} é ímpar — você DEVE somar +5. Cálculo correto: ${step.digit} + ⌊${step.neighbor}/2⌋(${step.halfNeighbor}) + 5(ímpar)${step.carry_in > 0 ? ` + ${step.carry_in}(carry)` : ''} = ${step.raw_result} → escreve ${step.digit_written}.`
    } else if (!step.isOdd && userAnswer === step.digit + step.halfNeighbor + 5 + step.carry_in) {
      errorExplanation = `O dígito ${step.digit} é PAR — não some +5. Apenas: ${step.digit} + ⌊${step.neighbor}/2⌋(${step.halfNeighbor})${step.carry_in > 0 ? ` + ${step.carry_in}(carry)` : ''} = ${step.raw_result} → escreve ${step.digit_written}.`
    } else if (userAnswer === step.digit + step.neighbor) {
      errorExplanation = `Você somou o vizinho inteiro (${step.neighbor}), mas no ×6 usa-se o MEIO-vizinho: ⌊${step.neighbor}/2⌋ = ${step.halfNeighbor}. Refaça: ${step.explanation}`
    } else {
      errorExplanation = `Para ×6 nesta posição: ${step.explanation}`
    }
  }

  else if (technique === 'x7') {
    if (step.isOdd && userAnswer === (2 * step.digit) + step.halfNeighbor + step.carry_in) {
      errorExplanation = `O dígito ${step.digit} é ímpar — você DEVE somar +5. Cálculo correto: (2×${step.digit}) + ⌊${step.neighbor}/2⌋(${step.halfNeighbor}) + 5(ímpar)${step.carry_in > 0 ? ` + ${step.carry_in}(carry)` : ''} = ${step.raw_result} → escreve ${step.digit_written}.`
    } else if (userAnswer === step.digit + step.halfNeighbor + (step.isOdd ? 5 : 0) + step.carry_in) {
      errorExplanation = `No ×7 você deve DOBRAR o dígito: (2×${step.digit}) não (${step.digit}). ${step.explanation}`
    } else {
      errorExplanation = `Para ×7 nesta posição: ${step.explanation}`
    }
  }

  else if (technique === 'x5') {
    if (userAnswer === step.digit + step.halfNeighbor + (step.isOdd ? 5 : 0) + step.carry_in) {
      errorExplanation = `No ×5 o dígito atual (${step.digit}) NÃO entra na soma. Use apenas: ⌊${step.neighbor}/2⌋(${step.halfNeighbor})${step.isOdd ? ` + 5(ímpar, dígito ${step.digit})` : ''} = ${step.raw_result} → escreve ${step.digit_written}.`
    } else if (step.isOdd && userAnswer === step.halfNeighbor + step.carry_in) {
      errorExplanation = `O dígito ${step.digit} é ímpar — some +5 ao meio-vizinho: ${step.halfNeighbor} + 5 = ${step.halfNeighbor + 5}${step.carry_in > 0 ? ` + ${step.carry_in}(carry)` : ''} = ${step.raw_result} → escreve ${step.digit_written}.`
    } else {
      errorExplanation = `Para ×5 nesta posição: ${step.explanation}`
    }
  }

  // Família complemento: ×9, ×8
  else if (technique === 'x9') {
    if (step.position === 0 && userAnswer === 9 - step.digit) {
      errorExplanation = `Para o dígito mais à direita no ×9, use 10 − dígito (não 9 − dígito). 10 − ${step.digit} = ${10 - step.digit} → escreve ${(10 - step.digit) % 10}${Math.floor((10 - step.digit) / 10) > 0 ? `, carry ${Math.floor((10 - step.digit) / 10)}` : ''}.`
    } else if (step.position > 0 && userAnswer === (10 - step.digit) + step.neighbor + step.carry_in) {
      errorExplanation = `Para posições do meio no ×9, use 9 − dígito (não 10 − dígito). (9 − ${step.digit}) + ${step.neighbor}${step.carry_in > 0 ? ` + ${step.carry_in}(carry)` : ''} = ${step.raw_result} → escreve ${step.digit_written}.`
    } else {
      errorExplanation = `Para ×9 nesta posição: ${step.explanation}`
    }
  }

  else if (technique === 'x8') {
    if (step.position === 0 && userAnswer === (9 - step.digit) * 2) {
      errorExplanation = `Para o primeiro dígito (mais à direita) no ×8, use (10 − dígito) × 2. (10 − ${step.digit}) × 2 = ${(10 - step.digit) * 2} → escreve ${((10 - step.digit) * 2) % 10}${Math.floor(((10 - step.digit) * 2) / 10) > 0 ? `, carry ${Math.floor(((10 - step.digit) * 2) / 10)}` : ''}.`
    } else if (step.position > 0 && userAnswer === (10 - step.digit) * 2 + step.neighbor + step.carry_in) {
      errorExplanation = `Para posições do meio no ×8, use (9 − dígito) × 2 (não 10 − dígito). (9 − ${step.digit}) × 2 + ${step.neighbor}${step.carry_in > 0 ? ` + ${step.carry_in}(carry)` : ''} = ${step.raw_result} → escreve ${step.digit_written}.`
    } else {
      errorExplanation = `Para ×8 nesta posição: ${step.explanation}`
    }
  }

  // Híbridos: ×4, ×3
  else if (technique === 'x4') {
    if (step.isOdd && userAnswer === (step.position === 0 ? (10 - step.digit) : (9 - step.digit)) + step.halfNeighbor + step.carry_in) {
      errorExplanation = `O dígito ${step.digit} é ímpar — não esqueça o +5. ${step.explanation}`
    } else {
      errorExplanation = `Para ×4 nesta posição: ${step.explanation}`
    }
  }

  else if (technique === 'x3') {
    if (step.isOdd && userAnswer === (step.position === 0 ? (10 - step.digit) : (9 - step.digit)) * 2 + step.halfNeighbor + step.carry_in) {
      errorExplanation = `O dígito ${step.digit} é ímpar — não esqueça o +5. ${step.explanation}`
    } else {
      errorExplanation = `Para ×3 nesta posição: ${step.explanation}`
    }
  }

  // Fallback sempre específico (usa a explicação gerada junto com o exercício)
  if (!errorExplanation) {
    errorExplanation = `Cálculo correto para esta posição: ${step.explanation}`
  }

  return {
    isCorrect: false,
    correctAnswer: step.digit_written,
    errorStep: step.position,
    errorExplanation,
    hint: step.explanation,
  }
}

// ─── Validador de resposta final (full_answer) ──────────────

export function validateFullAnswer(
  userAnswer: number,
  correctAnswer: number,
  operandA: number,
  operandB: number,
  technique: string
): ValidationResult {
  if (userAnswer === correctAnswer) {
    return { isCorrect: true, correctAnswer }
  }

  let errorExplanation = ''

  // Erros comuns de direção
  const reverseAnswer = parseInt(correctAnswer.toString().split('').reverse().join(''))
  if (userAnswer === reverseAnswer) {
    errorExplanation = `Você parece ter processado da esquerda para a direita. No método Trachtenberg, o processamento é SEMPRE da DIREITA para a ESQUERDA. Tente novamente começando pelo último dígito de ${operandA}.`
  } else if (userAnswer === operandA + operandB) {
    errorExplanation = `Você somou em vez de multiplicar. ${operandA} × ${operandB} = ${correctAnswer}, não ${operandA + operandB}.`
  } else {
    errorExplanation = `Resposta incorreta. ${operandA} × ${operandB} = ${correctAnswer}. Revise os passos da técnica ${technique.toUpperCase().replace('X', '×')}.`
  }

  return {
    isCorrect: false,
    correctAnswer,
    errorExplanation,
    hint: `Lembre: processe de baixo para cima (direita para esquerda), começando pelo ${operandA % 10} (último dígito de ${operandA}).`
  }
}

// ─── Validador de escolha de técnica ───────────────────────

export function validateTechniquePick(
  userChoice: string,
  recommendedTechnique: string,
  alternatives: string[]
): ValidationResult & { explanation: string } {
  const isCorrect = userChoice === recommendedTechnique

  if (isCorrect) {
    return {
      isCorrect: true,
      correctAnswer: 0,
      explanation: `Excelente escolha! ${recommendedTechnique} é realmente a técnica mais rápida para este problema.`
    }
  }

  return {
    isCorrect: false,
    correctAnswer: 0,
    errorExplanation: `${userChoice} funciona, mas ${recommendedTechnique} é mais rápido aqui porque requer menos passos.`,
    hint: alternatives.length > 1
      ? `As técnicas aplicáveis eram: ${alternatives.join(', ')}. A mais eficiente é ${recommendedTechnique}.`
      : undefined,
    explanation: `${recommendedTechnique} é a escolha ótima. Tente resolver com ela para comparar.`
  }
}
