-- ============================================================
-- CalcMaster — Seed: Currículo completo (Fase 1 publicada)
-- Fases 2–4 inseridas como is_published=false (premium, futuro)
-- ============================================================

-- ─────────────────────────────────────────
-- FASE 1 — Fundações (parcialmente gratuita)
-- ─────────────────────────────────────────

-- Módulo 0: Vocabulário e Conceitos Base
INSERT INTO public.modules
  (title, description, phase, order_index, system, technique, is_free, is_published, xp_reward)
VALUES (
  'Vocabulário Trachtenberg',
  'Aprenda os conceitos fundamentais que sustentam todo o método: vizinho, leading zero, meio-vizinho e regra do ímpar (+5). Sem isso, nada mais faz sentido.',
  1, 0, 'foundations', 'vocabulary', true, true, 30
);

-- Módulo 1: ×11
INSERT INTO public.modules
  (title, description, phase, order_index, system, technique, is_free, is_published, xp_reward)
VALUES (
  'Trachtenberg ×11',
  'Some o dígito ao seu vizinho. Simples assim — mas inclui casos com carry que a maioria dos apps ignora. Você vai aprender o método completo.',
  1, 1, 'trachtenberg', 'x11', true, true, 50
);

-- Módulo 2: ×12
INSERT INTO public.modules
  (title, description, phase, order_index, system, technique, is_free, is_published, xp_reward)
VALUES (
  'Trachtenberg ×12',
  'Dobre o dígito e some o vizinho. Uma extensão natural do ×11 com um passo a mais.',
  1, 2, 'trachtenberg', 'x12', true, true, 50
);

-- Módulo 3: Nikhilam Complemento
INSERT INTO public.modules
  (title, description, phase, order_index, system, technique, is_free, is_published, xp_reward)
VALUES (
  'Védica — Nikhilam Complemento',
  'Complemento em relação à potência de 10 mais próxima. O conceito mais poderoso da Matemática Védica — e o mais elegante.',
  1, 3, 'vedic', 'nikhilam_complement', true, true, 50
);

-- Módulo 4: Ekadhikena
INSERT INTO public.modules
  (title, description, phase, order_index, system, technique, is_free, is_published, xp_reward)
VALUES (
  'Védica — Quadrados Terminados em 5',
  'Para qualquer N5²: esquerda = N×(N+1), direita = 25. Sempre. Calcule 65² ou 125² em 2 segundos.',
  1, 4, 'vedic', 'ekadhikena', true, true, 50
);

-- Módulo 5: Beejank
INSERT INTO public.modules
  (title, description, phase, order_index, system, technique, is_free, is_published, xp_reward)
VALUES (
  'Védica — Beejank (Verificação)',
  'Digital roots como checksum. Verifique qualquer cálculo mentalmente em segundos. Uma ferramenta transversal para todos os módulos.',
  1, 5, 'vedic', 'beejank', false, true, 50
);

-- ─────────────────────────────────────────
-- FASE 2 — Expansão (premium, não publicada ainda)
-- ─────────────────────────────────────────

INSERT INTO public.modules
  (title, description, phase, order_index, system, technique, is_free, is_published, xp_reward)
VALUES
  ('Trachtenberg ×6',  'Some o dígito com o meio-vizinho. Se o dígito for ímpar, adicione 5.',      2, 0, 'trachtenberg', 'x6',              false, false, 60),
  ('Trachtenberg ×7',  'Dobre o dígito, some o meio-vizinho. Regra do ímpar (+5) aplicada.',        2, 1, 'trachtenberg', 'x7',              false, false, 60),
  ('Trachtenberg ×5',  'Apenas o meio-vizinho. O dígito atual não entra no cálculo.',               2, 2, 'trachtenberg', 'x5',              false, false, 60),
  ('Védica — Nikhilam Multiplicação', 'Multiplique números próximos a 100 com desvios negativos.',  2, 3, 'vedic',        'nikhilam_mult',   false, false, 70),
  ('Védica — Ekanyunena ×99/999',     'Multiplicação por 9s repetidos. Resultado instantâneo.',     2, 4, 'vedic',        'ekanyunena',      false, false, 60),
  ('Desafios Mistos Fase 1+2', 'Escolha a técnica mais rápida para cada problema.',                 2, 5, 'mixed',        'technique_pick',  false, false, 80);

-- ─────────────────────────────────────────
-- FASE 3 — Integração (premium)
-- ─────────────────────────────────────────

INSERT INTO public.modules
  (title, description, phase, order_index, system, technique, is_free, is_published, xp_reward)
VALUES
  ('Trachtenberg ×9',  'Subtração complementar: 10 − dígito para o último, 9 − dígito para os demais.',      3, 0, 'trachtenberg', 'x9',         false, false, 70),
  ('Trachtenberg ×8',  'Complemento dobrado. Extensão do ×9 com dobramento.',                                3, 1, 'trachtenberg', 'x8',         false, false, 70),
  ('Trachtenberg ×4',  'Primeiro híbrido: complemento + meio-vizinho + regra do ímpar.',                     3, 2, 'trachtenberg', 'x4',         false, false, 80),
  ('Trachtenberg ×3',  'A mais complexa do sistema. Todas as habilidades combinadas.',                       3, 3, 'trachtenberg', 'x3',         false, false, 90),
  ('Védica — Nikhilam Acima da Base', 'Desvios positivos. Ex: 102×104 = 10.608.',                           3, 4, 'vedic',        'nikhilam_above', false, false, 70),
  ('Védica — Urdhva-Tiryagbhyam 2×2', '3 passos: vertical-direita, cruzado, vertical-esquerda.',            3, 5, 'vedic',        'urdhva_2x2', false, false, 80),
  ('Védica — Yaavadunam', 'Quadrados de números próximos a potências de 10. Ex: 98² = 9.604.',               3, 6, 'vedic',        'yaavadunam', false, false, 70);

-- ─────────────────────────────────────────
-- FASE 4 — Domínio (premium)
-- ─────────────────────────────────────────

INSERT INTO public.modules
  (title, description, phase, order_index, system, technique, is_free, is_published, xp_reward)
VALUES
  ('Trachtenberg — Método das Duas Mãos', 'Multiplicação universal: qualquer número por qualquer número.',    4, 0, 'trachtenberg', 'two_hand',     false, false, 100),
  ('Trachtenberg — Adição Rápida',        'Nunca conte acima de 11. Somas longas em velocidade recorde.',    4, 1, 'trachtenberg', 'fast_add',     false, false, 80),
  ('Védica — Urdhva-Tiryagbhyam 3×3',    '5 passos com padrão de diamante. A multiplicação universal.',     4, 2, 'vedic',        'urdhva_3x3',   false, false, 100),
  ('Védica — Nikhilam Misto',             'Um acima, um abaixo da base. O caso mais complexo.',              4, 3, 'vedic',        'nikhilam_mixed', false, false, 100),
  ('Divisão — Trachtenberg + Védica',     'Os dois métodos de divisão. Você escolhe o que prefere.',         4, 4, 'mixed',        'division',     false, false, 100),
  ('Aplicações Reais',                    'Finanças, concursos, estimativas. Todas as técnicas em contexto.', 4, 5, 'mixed',        'applications', false, false, 120);

-- ─────────────────────────────────────────
-- LIÇÕES do Módulo 0 (Vocabulário) — Fase 1
-- ─────────────────────────────────────────

DO $$
DECLARE
  mod_vocabulary UUID;
  mod_x11        UUID;
  mod_x12        UUID;
BEGIN
  SELECT id INTO mod_vocabulary FROM public.modules WHERE technique = 'vocabulary' LIMIT 1;
  SELECT id INTO mod_x11        FROM public.modules WHERE technique = 'x11'        LIMIT 1;
  SELECT id INTO mod_x12        FROM public.modules WHERE technique = 'x12'        LIMIT 1;

  -- Lições do Módulo Vocabulário
  INSERT INTO public.lessons (module_id, title, stage, order_index, xp_reward, is_published, config) VALUES
    (mod_vocabulary, 'O que é o vizinho?', 1, 0, 20, true,
     '{"description": "Aprenda o conceito de vizinho: dígito imediatamente à direita. Para o último dígito, vizinho = 0.", "carry_required": false}'::jsonb),
    (mod_vocabulary, 'Pratique identificar vizinhos', 2, 1, 20, true,
     '{"exercise_count": 8, "requires_carry": false, "digit_count": 2}'::jsonb),
    (mod_vocabulary, 'Meio-vizinho e regra do ímpar', 1, 2, 20, true,
     '{"description": "Meio-vizinho = ⌊vizinho/2⌋. Se o dígito atual for ímpar, some 5.", "carry_required": false}'::jsonb),
    (mod_vocabulary, 'Pratique meio-vizinho', 2, 3, 20, true,
     '{"exercise_count": 8, "requires_carry": false, "digit_count": 2}'::jsonb),
    (mod_vocabulary, 'Desafio misto — vocabulário', 3, 4, 25, true,
     '{"exercise_count": 10, "requires_carry": "mixed", "digit_count": 2}'::jsonb);

  -- Lições do Módulo ×11
  INSERT INTO public.lessons (module_id, title, stage, order_index, xp_reward, is_published, config) VALUES
    (mod_x11, 'Como funciona o ×11', 1, 0, 20, true,
     '{"description": "resultado = dígito + vizinho + carry. Inclui casos SEM carry (34×11) E COM carry (75×11). Ambos obrigatórios.", "carry_required": "mixed", "show_carry_example": true}'::jsonb),
    (mod_x11, 'Prática guiada — ×11 sem carry', 2, 1, 20, true,
     '{"exercise_count": 8, "requires_carry": false, "digit_count": 2, "accuracy_gate": 80}'::jsonb),
    (mod_x11, 'Prática guiada — ×11 com carry', 2, 2, 20, true,
     '{"exercise_count": 8, "requires_carry": true, "digit_count": 2, "accuracy_gate": 80}'::jsonb),
    (mod_x11, 'Prática independente — ×11 misto', 3, 3, 25, true,
     '{"exercise_count": 10, "requires_carry": "mixed", "digit_count": 2, "accuracy_gate": 85}'::jsonb),
    (mod_x11, 'Speed Challenge — ×11', 4, 4, 30, true,
     '{"exercise_count": 10, "requires_carry": "mixed", "digit_count": 2, "time_limit_seconds": 120, "optional": true}'::jsonb);

  -- Lições do Módulo ×12
  INSERT INTO public.lessons (module_id, title, stage, order_index, xp_reward, is_published, config) VALUES
    (mod_x12, 'Como funciona o ×12', 1, 0, 20, true,
     '{"description": "resultado = (2 × dígito) + vizinho + carry. Dobra o dígito antes de somar o vizinho.", "carry_required": "mixed"}'::jsonb),
    (mod_x12, 'Prática guiada — ×12', 2, 1, 20, true,
     '{"exercise_count": 8, "requires_carry": "mixed", "digit_count": 2, "accuracy_gate": 80}'::jsonb),
    (mod_x12, 'Prática independente — ×12', 3, 2, 25, true,
     '{"exercise_count": 10, "requires_carry": "mixed", "digit_count": 3, "accuracy_gate": 85}'::jsonb),
    (mod_x12, 'Speed Challenge — ×12', 4, 3, 30, true,
     '{"exercise_count": 10, "requires_carry": "mixed", "digit_count": 2, "time_limit_seconds": 120, "optional": true}'::jsonb);

END $$;
