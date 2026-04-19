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
    title: 'Trachtenberg ×9',
    rules: [
      'Adicione ZERO À ESQUERDA antes de começar. O ×9 usa SUBTRAÇÃO — percorra da direita para a esquerda.',
      'POSIÇÃO 0 (extrema direita): escreva 10 − dígito. Se dígito=0, escreva 0 sem carry.',
      'POSIÇÕES INTERMEDIÁRIAS: escreva 9 − dígito + vizinho + carry. Se ≥ 10: escreva as unidades, carregue 1.',
      'LEADING ZERO (última posição): escreva vizinho − 1 + carry. Este é o(s) primeiro(s) dígito(s) do resultado.',
      'Atenção: pos 0 usa "10 − d" (complemento a 10), as demais usam "9 − d" (complemento a 9). A diferença é crítica.',
    ],
    example: 'SEM carry: 43×9 → [0]43 → 10−3=7 | 9−4+3=8 | 4−1=3 → 387\nCOM carry: 67×9 → 10−7=3 | 9−6+7=10→escreve 0,carry 1 | 6−1+1=6 → 603\nCARRY DUPLO: 243×9 → 10−3=7 | 9−4+3=8 | 9−2+4=11→escreve 1,carry 1 | 2−1+1=2 → 2187',
    tip: 'O ×9 inverte a lógica do sistema: em vez de somar o dígito, subtraia-o. Pos 0 usa "10-d"; as demais usam "9-d" — a diferença compensa o carry implícito da posição anterior.',
  },
  x8: {
    title: 'Trachtenberg ×8',
    rules: [
      'Adicione ZERO À ESQUERDA antes de começar. O ×8 também usa complementos, mas com fator 2.',
      'POSIÇÃO 0: escreva 2 × (10 − dígito). Se resultado ≥ 10: escreva as unidades, carregue o resto.',
      'POSIÇÕES INTERMEDIÁRIAS: escreva 2 × (9 − dígito) + vizinho + carry. Se ≥ 10: escreva unidades, carregue.',
      'LEADING ZERO: escreva vizinho − 2 + carry.',
      'Padrão: pos 0 usa "2×(10−d)" e as demais usam "2×(9−d)". O fator 2 dobra o complemento em relação ao ×9.',
    ],
    example: 'SEM carry: 43×8 → 2×(10−3)=14→escreve 4,carry 1 | 2×(9−4)+3+1=12→escreve 2,carry 1 | 4−2+1=3 → 344\nCOM carry: 37×8 → 2×(10−7)=6 | 2×(9−3)+7+0=19→escreve 9,carry 1 | 3−2+1=2 → 296\nCARRY DUPLO: 75×8 → 2×(10−5)=10→escreve 0,carry 1 | 2×(9−7)+5+1=10→escreve 0,carry 1 | 7−2+1=6 → 600',
    tip: '×8 = ×9 − ×1. O "2×complemento" surge porque ×8 = 2×4 = 2×(5−1). Compare com ×9: mesma estrutura, mas o complemento é dobrado.',
  },
  x4: {
    title: 'Trachtenberg ×4',
    rules: [
      'Adicione ZERO À ESQUERDA antes de começar. O ×4 = ×5 − ×1.',
      'Cada posição: `half(vizinho) + [+5 se ímpar] − dígito atual − empréstimo recebido`.',
      'Se o resultado for NEGATIVO: some +10 por vez até ficar ≥ 0. Cada +10 adicionado gera EMPRÉSTIMO +1 para a posição seguinte (à esquerda).',
      'O empréstimo máximo é 1 para a maioria das posições. Subtraia-o do cálculo da próxima posição.',
      'LEADING ZERO: `half(vizinho) − empréstimo`. Nunca gera carry nem empréstimo adicional.',
    ],
    example: 'COM empréstimo: 52×4 → half(0)+0−2=−2→+10=8,emp1 | half(2)+5−5−1=0 | half(5)=2 → 208\nDOIS empréstimos: 34×4 → 0+0−4=−4→+10=6,emp1 | half(4)+5−3−1=3 | half(3)=1 → 136\nEmpréstimo duplo: 97×4 → 0+5−7=−2→+10=8,emp1 | half(7)+5−9−1=−2→+10=8,emp1 | half(9)−1=3 → 388',
    tip: '×4 = ×5 − ×1: o half(vizinho)+ímpar é o componente ×5; subtrair o dígito é o −×1. Quando o resultado fica negativo, some 10 e passe empréstimo — é o carry ao contrário.',
  },
  x3: {
    title: 'Trachtenberg ×3',
    rules: [
      'Adicione ZERO À ESQUERDA. O ×3 = ×5 − ×2 — a técnica mais complexa do sistema Trachtenberg.',
      'Cada posição: `half(vizinho) + [+5 se ímpar] − 2×dígito − empréstimo recebido`.',
      'Se o resultado for negativo: some +10 repetidamente até ficar ≥ 0. Cada +10 adicionado = +1 de empréstimo para a próxima posição.',
      'O empréstimo pode ser 0, 1 ou 2 (máximo), pois 2×dígito chega até 18 enquanto half(viz)+5 chega até 9.',
      'LEADING ZERO: `half(vizinho) − empréstimo`. Se ainda negativo, some 10 (raro, ocorre para números grandes).',
    ],
    example: 'Empréstimo 1: 43×3 → half(0)+5−6=−1→+10=9,emp1 | half(3)+0−8−1=−8→+10=2,emp1 | half(4)−1=1 → 129\nEmpréstimo 2: 78×3 → half(0)+0−16=−16→+20=4,emp2 | half(8)+5−14−2=−7→+10=3,emp1 | half(7)−1=2 → 234\nEmpréstimos mistos: 99×3 → half(0)+5−18=−13→+20=7,emp2 | half(9)+5−18−2=−11→+20=9,emp2 | half(9)−2=2 → 297',
    tip: 'Chegando aqui, você domina todo o sistema Trachtenberg. O ×3 exige rastrear empréstimos de 0 a 2 — pratique lentamente: consistência primeiro, velocidade depois.',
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
  nikhilam_above: {
    title: 'Védica — Nikhilam Acima da Base',
    rules: [
      'Identifique a BASE = potência de 10 abaixo dos dois fatores (ambos acima da base). Ex: 102 e 104 → base 100.',
      'DESVIOS positivos: desvio = número − base. Ex: 102→+2, 104→+4.',
      'PARTE ESQUERDA = fator + desvio do OUTRO fator. Ex: 102+(+4)=106. Funciona nos dois sentidos: 104+2=106 ✓.',
      'PARTE DIREITA = desvio_A × desvio_B, com tantos dígitos quanto zeros na base. Ex: 2×4=08 (base 100 → 2 dígitos).',
      'Se a parte direita tiver mais dígitos que a base permite: carregue o excesso para a parte esquerda. Ex: desvios +12,+15 → 12×15=180 → 80 (direita) + carry 1 para esquerda: 127+1=128.',
    ],
    example: 'Desvios pequenos: 102×104 → dev +2,+4. Esq: 106. Dir: 08. → 10608\nDesvios médios: 103×108 → dev +3,+8. Esq: 111. Dir: 24. → 11124\nCom carry: 106×108 → dev +6,+8. Esq: 114. Dir: 48. → 11448',
    tip: 'Nikhilam funciona igual com desvios positivos ou negativos. A estrutura (esquerda|direita) é idêntica — apenas o sinal dos desvios muda. Combine com nikhilam_mult para dominar ambos os casos.',
  },
  urdhva_2x2: {
    title: 'Védica — Urdhva-Tiryagbhyam 2×2',
    rules: [
      'Para multiplicar AB × CD: aplique 3 passos verticais/cruzados da DIREITA para a ESQUERDA.',
      'PASSO 1 — coluna direita (vertical): B × D. Este é o dígito mais à direita do resultado.',
      'PASSO 2 — cruzado (tiryak): A×D + B×C. Some os dois produtos cruzados + carry do Passo 1.',
      'PASSO 3 — coluna esquerda (vertical): A × C + carry do Passo 2. Este(s) é(são) o(s) primeiro(s) dígito(s) do resultado.',
      'Aplique carry normalmente em cada passo: se resultado ≥ 10, escreva as unidades e carregue as dezenas para o próximo passo.',
    ],
    example: 'Sem carry: 23×45 → P1: 3×5=15→escreve 5,c1 | P2: 2×5+3×4+1=23→escreve 3,c2 | P3: 2×4+2=10 → 1035\nCom carry: 34×57 → P1: 4×7=28→escreve 8,c2 | P2: 3×7+4×5+2=43→escreve 3,c4 | P3: 3×5+4=19 → 1938\nCarry alto: 98×76 → P1: 8×6=48→escreve 8,c4 | P2: 9×6+8×7+4=110→escreve 0,c11 | P3: 9×7+11=74 → 7448',
    tip: '"Urdhva" = vertical, "Tiryagbhyam" = cruzado. Os 3 passos correspondem à expansão (a+b)(c+d) = ac + (ad+bc) + bd. É uma multiplicação 2×2 visualmente desenhada como um quadrado.',
  },
  yaavadunam: {
    title: 'Védica — Yaavadunam (Quadrados próximos à base)',
    rules: [
      'Identifique a BASE mais próxima = potência de 10 próxima do número (10, 100, 1000…).',
      'DESVIO = número − base (positivo se acima, negativo se abaixo). Ex: 98→−2, 103→+3.',
      'PARTE ESQUERDA = número + desvio = 2×número − base. Ex: 98+(−2)=96.',
      'PARTE DIREITA = desvio² (sempre positivo). Preencha com zeros à esquerda até ter tantos dígitos quanto zeros na base. Ex: (−2)²=4 → "04" para base 100.',
      'Se desvio² tiver mais dígitos que a base permite: carregue o excesso para a parte esquerda. Ex: 87² → dev=−13, 13²=169 → escreve 69 (2 dígitos) + carry 1 para esq: 74+1=75 → 7569.',
    ],
    example: 'Abaixo da base: 98² → dev=−2. Esq: 96. Dir: 04. → 9604\nAcima da base: 103² → dev=+3. Esq: 106. Dir: 09. → 10609\nDesvio grande: 87² → dev=−13. Esq: 74+1carry=75. Dir: 169→69. → 7569',
    tip: 'Yaavadunam é Nikhilam aplicado a quadrados: N²=(N+d)|d² onde d=N−base. A parte esquerda usa o desvio uma vez, a parte direita usa duas vezes (d²). Combina o que você aprendeu em nikhilam com o conceito de quadrado.',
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
  two_hand: {
    title: 'Trachtenberg — Multiplicação Geral (Duas Mãos)',
    rules: [
      'Adicione ZERO À ESQUERDA em ambos os fatores. Para cada posição P do resultado (P=0 à direita), calcule a SOMA DOS CRUZAMENTOS: todos os pares A[i] × B[j] onde i + j = P (i, j = índices da direita, começando em 0).',
      'Use dois dedos para rastrear: um percorre A da direita para a esquerda, outro percorre B da esquerda para a direita — daí "duas mãos". A cada par, i sobe e j desce enquanto i+j=P.',
      'Some todos os produtos cruzados da posição P mais o carry anterior. Se total ≥ 10: escreva as unidades, carregue as dezenas.',
      'Continue até cobrir todos os índices válidos (incluindo os leading zeros de ambos os fatores). O resultado tem N_A + N_B dígitos totais.',
      'Para 2×2 é idêntico ao Urdhva 2×2 (3 posições); para 3×3 é idêntico ao Urdhva 3×3 (5 posições). O método das duas mãos é a versão universal para qualquer quantidade de dígitos.',
    ],
    example: '2×2: 23×45 → [0]23×[0]45\nP0:3×5=15→5,c1 | P1:3×4+2×5+1=23→3,c2 | P2:3×0+2×4+0×3+2=10→0,c1 | P3:0×4+0×2+1=1 → 1035 ✓\n3×2: 123×45\nP0:3×5=15→5,c1 | P1:3×4+2×5+1=23→3,c2 | P2:3×0+2×4+1×5+2=15→5,c1 | P3:2×0+1×4+1=5 → 5535 ✓\n3×3: 123×456\nP0:3×6=18→8,c1 | P1:3×5+2×6+1=28→8,c2 | P2:3×4+2×5+1×6+2=30→0,c3 | P3:2×4+1×5+3=16→6,c1 | P4:1×4+1=5 | P5:0 → 56088 ✓',
    tip: 'O método das duas mãos é o Urdhva generalizado: N_A + N_B − 1 posições, cada uma sendo uma soma de cruzamentos. Memorize o padrão "i sobe, j desce" e qualquer multiplicação se torna sistemática.',
  },
  fast_add: {
    title: 'Trachtenberg — Adição Rápida',
    rules: [
      'Regra de ouro: NUNCA conte acima de 11. Quando o acumulado alcança 10 ou mais em qualquer passo, faça uma MARCA (dot) e continue a partir do resto (acumulado − 10).',
      'Para somar uma coluna de números: comece do topo, acumule dígito a dígito. Cada marca representa um carry de 10 para a próxima coluna.',
      'Ao final da coluna: o dígito do resultado é o acumulado final; o número de marcas é o carry para a coluna seguinte.',
      'Para somar múltiplas colunas: processe da coluna das unidades para a esquerda. As marcas da coluna anterior somam ao total da coluna atual.',
      'VANTAGEM: nunca precisa memorizar somas acima de 11. O limite "10" é a única regra; o carry automático elimina erros de transporte em colunas longas.',
    ],
    example: 'COLUNA SIMPLES — 8+7+9+6+4:\n0→+8=8 | +7=15→marca,cont.5 | +9=14→marca,cont.4 | +6=10→marca,cont.0 | +4=4\nResultado: 4 + 3 marcas×10 = 34 ✓\n\nSOMATÓRIO — 85+63+47:\nUnidades (5+3+7): 5→+3=8→+7=15→marca,5. Escreve 5, carry=1 marca.\nDezenas (8+6+4+1carry): 8→+6=14→marca,4→+4=8→+1=9. Escreve 9, carry=1 marca.\nCentenas: 0+0+0+1=1. Escreve 1. → 195 ✓',
    tip: '"Nunca acima de 11" libera a memória de trabalho: você rastreia apenas um número pequeno (0–9) e conta marcas. Em colunas longas com muitos dígitos, isso é mais rápido e seguro do que manter somas grandes na cabeça.',
  },
  urdhva_3x3: {
    title: 'Védica — Urdhva-Tiryagbhyam 3×3',
    rules: [
      'Para multiplicar ABC × DEF: aplique 5 passos verticais/cruzados da DIREITA para a ESQUERDA, seguindo o padrão de diamante 1-2-3-2-1.',
      'PASSO 1 (extrema direita — vertical): C × F. Um único produto.',
      'PASSO 2 (dois cruzamentos): B×F + C×E + carry do P1.',
      'PASSO 3 (centro — diamante completo): A×F + B×E + C×D + carry do P2. Três produtos simultâneos — o passo mais trabalhoso.',
      'PASSO 4 (dois cruzamentos, espelho do P2): A×E + B×D + carry do P3. PASSO 5 (extrema esquerda — vertical): A×D + carry do P4.',
    ],
    example: 'Sem carry alto: 123×456 (A=1,B=2,C=3 | D=4,E=5,F=6)\nP1:3×6=18→8,c1 | P2:2×6+3×5+1=28→8,c2 | P3:1×6+2×5+3×4+2=30→0,c3 | P4:1×5+2×4+3=16→6,c1 | P5:1×4+1=5 → 56088 ✓\n\nCom carry: 234×567 (A=2,B=3,C=4 | D=5,E=6,F=7)\nP1:4×7=28→8,c2 | P2:3×7+4×6+2=47→7,c4 | P3:2×7+3×6+4×5+4=56→6,c5 | P4:2×6+3×5+5=32→2,c3 | P5:2×5+3=13 → 132678 ✓',
    tip: '"Urdhva" = vertical, "Tiryagbhyam" = cruzado. O padrão 1-2-3-2-1 dos 5 passos é a expansão de (a+b+c)(d+e+f). Compare com Urdhva 2×2 (padrão 1-2-1): cada dígito extra adiciona uma camada ao diamante.',
  },
  nikhilam_mixed: {
    title: 'Védica — Nikhilam Misto (Acima × Abaixo da Base)',
    rules: [
      'Identifique a BASE. Um fator ACIMA (desvio positivo), outro ABAIXO (desvio negativo). Ex: 103 e 97 → base 100 → desvios +3 e −3.',
      'PARTE ESQUERDA = qualquer fator + desvio do OUTRO (idêntico ao Nikhilam normal). Ex: 103+(−3)=100 ou 97+(+3)=100.',
      'PARTE DIREITA = desvio_positivo × desvio_negativo → SEMPRE NEGATIVO (sinais opostos). Ex: (+3)×(−3)=−9.',
      'AJUSTE OBRIGATÓRIO (parte direita negativa): subtraia 1 da parte esquerda E some o valor da base à parte direita. Ex: esq=100−1=99, dir=−9+100=91.',
      'Preencha a parte direita com tantos dígitos quantos zeros tem a base (base 100 → 2 dígitos). Se |dir_negativo| ≥ base: ajuste adicional com mais −1 na esquerda.',
    ],
    example: 'Desvios iguais: 103×97 → base 100, dev +3,−3. Esq:100. Dir:−9→ajuste→esq=99,dir=91 → 9991 ✓\nDesvios desiguais: 108×95 → base 100, dev +8,−5. Esq:103. Dir:−40→ajuste→esq=102,dir=60 → 10260 ✓\nDesvio grande: 112×98 → base 100, dev +12,−2. Esq:110. Dir:−24→ajuste→esq=109,dir=76 → 10976 ✓',
    tip: 'O ajuste (esq−1, dir+base) é o equivalente de "tomar emprestado" da parte esquerda. Acontece porque o produto dos desvios é negativo — o único caso do sistema Nikhilam que exige esse passo extra. Compare: Nikhilam abaixo→dir positivo (sem ajuste); Nikhilam acima→dir positivo (sem ajuste); Nikhilam misto→dir SEMPRE negativo.',
  },
  division: {
    title: 'Divisão Mental — Trachtenberg + Védica',
    rules: [
      'MÉTODO 1 — Trachtenberg (divisão curta): percorra o dividendo da esquerda para a direita. Mantenha um "número de trabalho" (trab), iniciando em 0.',
      'A cada dígito d: forme (trab×10 + d). Calcule quociente_digit = floor ÷ divisor e novo trab = resto. Escreva o dígito do quociente e atualize trab. Continue até o último dígito; o trab final é o resto da divisão.',
      'MÉTODO 2 — Védica (Nikhilam inverso): para divisores próximos de uma potência de 10. Complemento = base − divisor. Ex: ÷99 → base 100, complemento=1.',
      'Separe o dividendo em grupos do tamanho dos zeros da base (÷99 → grupos de 2). Primeiro grupo = quociente parcial. Calcule: quociente_parcial × complemento + próximo_grupo. Ajuste se o resultado ≥ divisor (incremente quociente, subtraia divisor).',
      'ESCOLHA DO MÉTODO: Trachtenberg serve para qualquer divisor; use Nikhilam quando o complemento do divisor for ≤ 3 (divisores 9, 98, 97, 99, 998, 997…).',
    ],
    example: 'TRACHTENBERG — 2856÷7:\ntrab=0: 2→2÷7=0,t=2 | 28÷7=4,t=0 | 5→5÷7=0,t=5 | 56÷7=8,t=0 → 408 ✓\n\nTRACHTENBERG — 1932÷4:\nt=0: 1→0,t=1 | 19÷4=4,t=3 | 33÷4=8,t=1 | 12÷4=3,t=0 → 483 ✓\n\nVÉDICA — 9702÷99 (complemento=1):\nGrupos: 97|02. Parcial=97. Ajuste: 97×1+02=99=divisor → quociente=97+1=98, resto=0 ✓',
    tip: 'Trachtenberg divide qualquer número mantendo um "resto corrente" a cada passo — é a divisão longa executada mentalmente. Nikhilam inverte a lógica: usa o complemento para eliminar subtrações repetidas. Para ÷9: Trachtenberg trivial; para ÷99: Nikhilam trivial (complemento=1).',
  },
  applications: {
    title: 'Aplicações Reais — Cálculo Mental em Contexto',
    rules: [
      'PERCENTAGENS: decomponha em frações convenientes. 10%=÷10; 5%=metade de 10%; 1%=÷100; 25%=÷4; 20%=÷5. Combine: 18% = 10%+5%+3×1%.',
      'ESTIMATIVA + AJUSTE: arredonde para o número conveniente mais próximo, compute, ajuste a diferença. Ex: 197×8 → 200×8=1600 − 3×8=24 → 1576.',
      'JUROS E FINANÇAS: taxa_mensal × 12 ≈ taxa_anual simples. Para crescimento aproximado: cada 1% ao mês ≈ 12% ao ano (linear) ou 12,68% (composto).',
      'CONCURSOS: combine as técnicas pela estrutura do número. Número × 99? → Ekanyunena. Par próximo de 100? → Nikhilam. Terminado em 5 ao quadrado? → Ekadhikena. Qualquer 2×2? → Urdhva. Geral? → Duas Mãos.',
      'VERIFICAÇÃO RÁPIDA: use Beejank (Beejank) para confirmar qualquer multiplicação em 10 segundos. Um Beejank errado garante resposta errada; um Beejank correto é fortemente sugestivo de acerto.',
    ],
    example: 'PERCENTAGEM: 18% de 250 → 10%(25)+5%(12,5)+3×1%(7,5) = 45 ✓\n\nESTIMATIVA: 197×8 → 200×8=1600 − 3×8=24 → 1576 ✓\n\nESCOLHA DE TÉCNICA: 103×97\n→ Par misto (acima/abaixo de 100)? Nikhilam Misto!\n→ Esq:100, Dir:(+3)×(−3)=−9→ajuste→esq=99,dir=91 → 9991 ✓\n\nVERIFICAÇÃO: Beejank(103)=4, Beejank(97)=7, 4×7=28→B=1. Beejank(9991)=9+9+9+1=28→1 ✓',
    tip: 'A habilidade final não é dominar uma técnica, mas ESCOLHER a certa em 1–2 segundos. Pratique identificando padrões: terminado em 5²→Ekadhikena; ×9/×99→Ekanyunena; par próximo de 100→Nikhilam; 2×2 qualquer→Urdhva; geral→Duas Mãos.',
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

