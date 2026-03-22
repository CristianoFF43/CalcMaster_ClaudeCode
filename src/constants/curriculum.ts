// ============================================================
// CalcMaster — Definição do currículo (frontend)
// Espelho das entradas no seed SQL — usado para UI e navegação
// ============================================================

export type SystemType = 'trachtenberg' | 'vedic' | 'mixed' | 'foundations'

export interface ModuleDefinition {
  orderIndex: number
  phase: 1 | 2 | 3 | 4
  title: string
  description: string
  system: SystemType
  technique: string
  isFree: boolean
  xpReward: number
  stageCount: number
}

export const CURRICULUM: ModuleDefinition[] = [
  // ── Fase 1 — Fundações ──────────────────────────────────
  {
    orderIndex: 0, phase: 1,
    title: 'Vocabulário Trachtenberg',
    description: 'Vizinho, leading zero, meio-vizinho e regra do ímpar (+5). O alicerce de todo o método.',
    system: 'foundations', technique: 'vocabulary',
    isFree: true, xpReward: 30, stageCount: 5,
  },
  {
    orderIndex: 1, phase: 1,
    title: 'Trachtenberg ×11',
    description: 'Some o dígito ao seu vizinho. Inclui casos com carry — a regra completa, não a versão simplificada.',
    system: 'trachtenberg', technique: 'x11',
    isFree: true, xpReward: 50, stageCount: 5,
  },
  {
    orderIndex: 2, phase: 1,
    title: 'Trachtenberg ×12',
    description: 'Dobre o dígito e some o vizinho.',
    system: 'trachtenberg', technique: 'x12',
    isFree: true, xpReward: 50, stageCount: 4,
  },
  {
    orderIndex: 3, phase: 1,
    title: 'Védica — Nikhilam Complemento',
    description: 'Complemento em relação à potência de 10 mais próxima. O conceito mais poderoso da Matemática Védica.',
    system: 'vedic', technique: 'nikhilam_complement',
    isFree: true, xpReward: 50, stageCount: 4,
  },
  {
    orderIndex: 4, phase: 1,
    title: 'Védica — Quadrados Terminados em 5',
    description: 'Para N5²: esquerda = N×(N+1), direita = 25. Calcule 65² em 2 segundos.',
    system: 'vedic', technique: 'ekadhikena',
    isFree: true, xpReward: 50, stageCount: 4,
  },
  {
    orderIndex: 5, phase: 1,
    title: 'Védica — Beejank (Verificação)',
    description: 'Digital roots como checksum. Verifique qualquer cálculo mentalmente em segundos.',
    system: 'vedic', technique: 'beejank',
    isFree: false, xpReward: 50, stageCount: 4,
  },

  // ── Fase 2 — Expansão ───────────────────────────────────
  {
    orderIndex: 0, phase: 2,
    title: 'Trachtenberg ×6',
    description: 'Dígito + meio-vizinho. Se ímpar, +5.',
    system: 'trachtenberg', technique: 'x6',
    isFree: false, xpReward: 60, stageCount: 5,
  },
  {
    orderIndex: 1, phase: 2,
    title: 'Trachtenberg ×7',
    description: '2×dígito + meio-vizinho. Se ímpar, +5.',
    system: 'trachtenberg', technique: 'x7',
    isFree: false, xpReward: 60, stageCount: 5,
  },
  {
    orderIndex: 2, phase: 2,
    title: 'Trachtenberg ×5',
    description: 'Apenas meio-vizinho. O dígito não entra.',
    system: 'trachtenberg', technique: 'x5',
    isFree: false, xpReward: 60, stageCount: 5,
  },
  {
    orderIndex: 3, phase: 2,
    title: 'Védica — Nikhilam Multiplicação',
    description: 'Multiplique números próximos a 100 com desvios negativos.',
    system: 'vedic', technique: 'nikhilam_mult',
    isFree: false, xpReward: 70, stageCount: 4,
  },
  {
    orderIndex: 4, phase: 2,
    title: 'Védica — Ekanyunena ×99/999',
    description: 'Multiplicação por 9s repetidos. Resultado instantâneo.',
    system: 'vedic', technique: 'ekanyunena',
    isFree: false, xpReward: 60, stageCount: 4,
  },
  {
    orderIndex: 5, phase: 2,
    title: 'Desafios Mistos Fase 1+2',
    description: 'Escolha a técnica mais rápida para cada problema.',
    system: 'mixed', technique: 'technique_pick',
    isFree: false, xpReward: 80, stageCount: 3,
  },

  // ── Fase 3 — Integração ─────────────────────────────────
  {
    orderIndex: 0, phase: 3,
    title: 'Trachtenberg ×9',
    description: 'Subtração complementar: 10−d para o último dígito, 9−d para os demais.',
    system: 'trachtenberg', technique: 'x9',
    isFree: false, xpReward: 70, stageCount: 5,
  },
  {
    orderIndex: 1, phase: 3,
    title: 'Trachtenberg ×8',
    description: 'Complemento dobrado.',
    system: 'trachtenberg', technique: 'x8',
    isFree: false, xpReward: 70, stageCount: 5,
  },
  {
    orderIndex: 2, phase: 3,
    title: 'Trachtenberg ×4',
    description: 'Complemento + meio-vizinho + regra do ímpar.',
    system: 'trachtenberg', technique: 'x4',
    isFree: false, xpReward: 80, stageCount: 5,
  },
  {
    orderIndex: 3, phase: 3,
    title: 'Trachtenberg ×3',
    description: 'A mais complexa. Todas as habilidades combinadas.',
    system: 'trachtenberg', technique: 'x3',
    isFree: false, xpReward: 90, stageCount: 5,
  },
  {
    orderIndex: 4, phase: 3,
    title: 'Védica — Nikhilam Acima da Base',
    description: 'Desvios positivos. Ex: 102×104 = 10.608.',
    system: 'vedic', technique: 'nikhilam_above',
    isFree: false, xpReward: 70, stageCount: 4,
  },
  {
    orderIndex: 5, phase: 3,
    title: 'Védica — Urdhva-Tiryagbhyam 2×2',
    description: '3 passos: vertical-direita, cruzado, vertical-esquerda.',
    system: 'vedic', technique: 'urdhva_2x2',
    isFree: false, xpReward: 80, stageCount: 4,
  },
  {
    orderIndex: 6, phase: 3,
    title: 'Védica — Yaavadunam',
    description: 'Quadrados de números próximos a potências de 10. Ex: 98² = 9.604.',
    system: 'vedic', technique: 'yaavadunam',
    isFree: false, xpReward: 70, stageCount: 4,
  },

  // ── Fase 4 — Domínio ────────────────────────────────────
  {
    orderIndex: 0, phase: 4,
    title: 'Trachtenberg — Método das Duas Mãos',
    description: 'Multiplicação universal: qualquer número por qualquer número.',
    system: 'trachtenberg', technique: 'two_hand',
    isFree: false, xpReward: 100, stageCount: 5,
  },
  {
    orderIndex: 1, phase: 4,
    title: 'Trachtenberg — Adição Rápida',
    description: 'Nunca conte acima de 11. Somas longas em velocidade recorde.',
    system: 'trachtenberg', technique: 'fast_add',
    isFree: false, xpReward: 80, stageCount: 4,
  },
  {
    orderIndex: 2, phase: 4,
    title: 'Védica — Urdhva-Tiryagbhyam 3×3',
    description: '5 passos com padrão de diamante. A multiplicação universal.',
    system: 'vedic', technique: 'urdhva_3x3',
    isFree: false, xpReward: 100, stageCount: 4,
  },
  {
    orderIndex: 3, phase: 4,
    title: 'Védica — Nikhilam Misto',
    description: 'Um acima, um abaixo da base. Ex: 103×97 = 9.991.',
    system: 'vedic', technique: 'nikhilam_mixed',
    isFree: false, xpReward: 100, stageCount: 4,
  },
  {
    orderIndex: 4, phase: 4,
    title: 'Divisão — Trachtenberg + Védica',
    description: 'Os dois métodos de divisão. Você escolhe.',
    system: 'mixed', technique: 'division',
    isFree: false, xpReward: 100, stageCount: 4,
  },
  {
    orderIndex: 5, phase: 4,
    title: 'Aplicações Reais',
    description: 'Finanças, concursos, estimativas. Todas as técnicas em contexto.',
    system: 'mixed', technique: 'applications',
    isFree: false, xpReward: 120, stageCount: 5,
  },
]

export const PHASE_LABELS: Record<number, string> = {
  1: 'Fundações',
  2: 'Expansão',
  3: 'Integração',
  4: 'Domínio',
}

export const SYSTEM_LABELS: Record<SystemType, string> = {
  foundations:   'Fundamentos',
  trachtenberg:  'Trachtenberg',
  vedic:         'Matemática Védica',
  mixed:         'Misto',
}

// Sequência pedagógica obrigatória (Trachtenberg)
export const TRACHTENBERG_SEQUENCE = ['x11', 'x12', 'x6', 'x7', 'x5', 'x9', 'x8', 'x4', 'x3']
