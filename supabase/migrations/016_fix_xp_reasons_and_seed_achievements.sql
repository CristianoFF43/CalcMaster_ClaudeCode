-- ============================================================
-- CalcMaster — Migração 016
-- 1. Adiciona phase_quiz_complete e phase_quiz_time_bonus ao CHECK
--    de xp_transactions.reason (faltavam desde o início)
-- 2. Garante seed das conquistas (INSERT IF EMPTY)
-- ============================================================

-- ─────────────────────────────────────────
-- 1. CORRIGE constraint de reason em xp_transactions
-- ─────────────────────────────────────────

ALTER TABLE public.xp_transactions
  DROP CONSTRAINT IF EXISTS xp_transactions_reason_check;

ALTER TABLE public.xp_transactions
  ADD CONSTRAINT xp_transactions_reason_check
  CHECK (reason IN (
    'lesson_complete',
    'module_complete',
    'streak_daily',
    'speed_challenge',
    'speed_personal_best',
    'perfect_score',
    'review_complete',
    'achievement_unlock',
    'technique_pick_correct',
    'phase_quiz_complete',
    'phase_quiz_time_bonus'
  ));

-- ─────────────────────────────────────────
-- 2. SEED de conquistas (só executa se a tabela estiver vazia)
-- ─────────────────────────────────────────

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.achievements) = 0 THEN

    INSERT INTO public.achievements (title, description, category, rule_type, rule_value, xp_reward) VALUES

      -- Progresso geral
      ('Primeira Faisca',   'Complete seu primeiro modulo concluido e inicie sua jornada no calculo mental.', 'completion', 'lessons_complete', 1,  100),
      ('Tres na Conta',     'Conclua 3 modulos. Ritmo inicial estabelecido.',                                 'completion', 'lessons_complete', 3,  120),
      ('Ritmo de Estudos',  'Conclua 10 modulos e mantenha constancia na pratica.',                           'completion', 'lessons_complete', 10, 180),
      ('Mapa Aberto',       'Conclua 25 modulos e complete o percurso principal de conteudo.',                'completion', 'lessons_complete', 25, 350),

      -- Fases
      ('Fase 1 Conquistada', 'Complete toda a Fase 1 - Fundacoes.',                              'completion', 'phase_complete', 1, 250),
      ('Fase 2 Conquistada', 'Complete toda a Fase 2 - Expansao.',                               'completion', 'phase_complete', 2, 300),
      ('Fase 3 Conquistada', 'Complete toda a Fase 3 - Integracao.',                             'completion', 'phase_complete', 3, 350),
      ('Fase 4 Conquistada', 'Complete toda a Fase 4 - Dominio e finalize a trilha principal.', 'completion', 'phase_complete', 4, 500),

      -- Streak
      ('Sequencia de 3',    'Mantenha um streak de 3 dias consecutivos de pratica.',               'streak', 'streak_days', 3,  100),
      ('Uma Semana Solida', '7 dias seguidos. Voce esta construindo um habito real.',              'streak', 'streak_days', 7,  200),
      ('Sem Descanso',      '14 dias de pratica consecutiva. Sua mente esta ficando mais rapida.', 'streak', 'streak_days', 14, 350),
      ('Mes Completo',      '30 dias ininterruptos. Poucos chegam aqui.',                          'streak', 'streak_days', 30, 500),
      ('Constancia de Aco', '60 dias consecutivos. Disciplina em nivel avancado.',                 'streak', 'streak_days', 60, 700),

      -- Tecnica
      ('Mestre do x11',              'Domine sua primeira tecnica com status de maestria.',            'technique', 'module_mastered', 1,  150),
      ('Colecionador de Maestrias',  'Domine 3 tecnicas diferentes.',                                 'technique', 'module_mastered', 3,  260),
      ('Arsenal Dominado',           'Domine 10 tecnicas e amplie seu repertorio de calculo mental.', 'technique', 'module_mastered', 10, 420),
      ('Dois Sistemas',              'Avance em Trachtenberg e Matematica Vedica.',                   'technique', 'systems_started', 2,  200),

      -- Speed
      ('Velocista', 'Complete seu primeiro Speed Challenge.',                   'speed', 'speed_challenge_complete', 1,  120),
      ('Turbo 10',  'Complete 10 sessoes de Speed Challenge.',                  'speed', 'speed_challenge_complete', 10, 260),
      ('Recordista','Bata seu recorde pessoal em um Speed Challenge.',          'speed', 'personal_best',            1,  160),

      -- Acuracia
      ('Perfeicao 5',        'Acumule 5 licoes com 100% de acerto.',  'accuracy', 'perfect_lessons_streak', 5,  250),
      ('Precisao Cirurgica', 'Acumule 15 licoes com 100% de acerto.', 'accuracy', 'perfect_lessons_streak', 15, 450),

      -- XP
      ('Mil Pontos',        'Acumule 1.000 XP.',                                   'xp', 'xp_total', 1000,  200),
      ('Tres Mil XP',       'Acumule 3.000 XP.',                                   'xp', 'xp_total', 3000,  350),
      ('Oito Mil XP',       'Acumule 8.000 XP.',                                   'xp', 'xp_total', 8000,  600),
      ('Lenda em Formacao', 'Acumule 15.000 XP e alcance o patamar de elite.',     'xp', 'xp_total', 15000, 900),

      -- Simulados
      ('Primeiro Simulado',  'Complete seu primeiro simulado de fase.',                                             'completion', 'quiz_complete',   1, 150),
      ('Relampago',          'Termine um simulado rapido o suficiente para ganhar o bonus de velocidade.',          'speed',      'quiz_time_bonus',  1, 200),
      ('Gabarito Perfeito',  'Acerte 100% das questoes em um simulado de fase. Sem margem de erro.',               'accuracy',   'quiz_perfect',     1, 300),
      ('Mestre dos Simulados','Passe em todos os 4 simulados de fase. Dominio completo da trilha.',                'completion', 'quizzes_passed',   4, 600);

  END IF;
END $$;
