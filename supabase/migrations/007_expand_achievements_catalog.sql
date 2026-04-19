-- ============================================================
-- CalcMaster - Migration 007: Expande catalogo de conquistas
-- Atualiza conquistas existentes por (category, rule_type, rule_value)
-- e insere as novas sem quebrar user_achievements ja vinculadas.
-- ============================================================

WITH catalog (
  title,
  description,
  category,
  rule_type,
  rule_value,
  xp_reward,
  is_active
) AS (
  VALUES
    -- Progresso geral
    ('Primeira Faisca', 'Complete seu primeiro modulo concluido e inicie sua jornada no calculo mental.', 'completion', 'lessons_complete', 1, 100, true),
    ('Tres na Conta', 'Conclua 3 modulos. Ritmo inicial estabelecido.', 'completion', 'lessons_complete', 3, 120, true),
    ('Ritmo de Estudos', 'Conclua 10 modulos e mantenha constancia na pratica.', 'completion', 'lessons_complete', 10, 180, true),
    ('Mapa Aberto', 'Conclua 25 modulos e complete o percurso principal de conteudo.', 'completion', 'lessons_complete', 25, 350, true),

    -- Fases
    ('Fase 1 Conquistada', 'Complete toda a Fase 1 - Fundacoes.', 'completion', 'phase_complete', 1, 250, true),
    ('Fase 2 Conquistada', 'Complete toda a Fase 2 - Expansao.', 'completion', 'phase_complete', 2, 300, true),
    ('Fase 3 Conquistada', 'Complete toda a Fase 3 - Integracao.', 'completion', 'phase_complete', 3, 350, true),
    ('Fase 4 Conquistada', 'Complete toda a Fase 4 - Dominio e finalize a trilha principal.', 'completion', 'phase_complete', 4, 500, true),

    -- Streak
    ('Sequencia de 3', 'Mantenha um streak de 3 dias consecutivos de pratica.', 'streak', 'streak_days', 3, 100, true),
    ('Uma Semana Solida', '7 dias seguidos. Voce esta construindo um habito real.', 'streak', 'streak_days', 7, 200, true),
    ('Sem Descanso', '14 dias de pratica consecutiva. Sua mente esta ficando mais rapida.', 'streak', 'streak_days', 14, 350, true),
    ('Mes Completo', '30 dias ininterruptos. Poucos chegam aqui.', 'streak', 'streak_days', 30, 500, true),
    ('Constancia de Aco', '60 dias consecutivos. Disciplina em nivel avancado.', 'streak', 'streak_days', 60, 700, true),

    -- Tecnica
    ('Mestre do x11', 'Domine sua primeira tecnica com status de maestria.', 'technique', 'module_mastered', 1, 150, true),
    ('Colecionador de Maestrias', 'Domine 3 tecnicas diferentes.', 'technique', 'module_mastered', 3, 260, true),
    ('Arsenal Dominado', 'Domine 10 tecnicas e amplie seu repertorio de calculo mental.', 'technique', 'module_mastered', 10, 420, true),
    ('Dois Sistemas', 'Avance em Trachtenberg e Matematica Vedica.', 'technique', 'systems_started', 2, 200, true),

    -- Speed
    ('Velocista', 'Complete seu primeiro Speed Challenge.', 'speed', 'speed_challenge_complete', 1, 120, true),
    ('Turbo 10', 'Complete 10 sessoes de Speed Challenge.', 'speed', 'speed_challenge_complete', 10, 260, true),
    ('Recordista', 'Bata seu recorde pessoal em um Speed Challenge.', 'speed', 'personal_best', 1, 160, true),

    -- Acuracia
    ('Perfeicao 5', 'Acumule 5 licoes com 100% de acerto.', 'accuracy', 'perfect_lessons_streak', 5, 250, true),
    ('Precisao Cirurgica', 'Acumule 15 licoes com 100% de acerto.', 'accuracy', 'perfect_lessons_streak', 15, 450, true),

    -- XP
    ('Mil Pontos', 'Acumule 1.000 XP.', 'xp', 'xp_total', 1000, 200, true),
    ('Tres Mil XP', 'Acumule 3.000 XP.', 'xp', 'xp_total', 3000, 350, true),
    ('Oito Mil XP', 'Acumule 8.000 XP.', 'xp', 'xp_total', 8000, 600, true),
    ('Lenda em Formacao', 'Acumule 15.000 XP e alcance o patamar de elite.', 'xp', 'xp_total', 15000, 900, true),

    -- Simulados
    ('Primeiro Simulado', 'Complete seu primeiro simulado de fase. O teste revela o que a pratica consolidou.', 'completion', 'quiz_complete', 1, 150, true),
    ('Relampago', 'Termine um simulado rapido o suficiente para ganhar o bonus de velocidade.', 'speed', 'quiz_time_bonus', 1, 200, true),
    ('Gabarito Perfeito', 'Acerte 100% das questoes em um simulado de fase. Sem margem de erro.', 'accuracy', 'quiz_perfect', 1, 300, true),
    ('Mestre dos Simulados', 'Passe em todos os 4 simulados de fase. Dominio completo da trilha.', 'completion', 'quizzes_passed', 4, 600, true)
),
updated AS (
  UPDATE public.achievements a
  SET
    title = c.title,
    description = c.description,
    xp_reward = c.xp_reward,
    is_active = c.is_active
  FROM catalog c
  WHERE a.category = c.category
    AND a.rule_type = c.rule_type
    AND a.rule_value = c.rule_value
  RETURNING a.id
)
INSERT INTO public.achievements (
  title,
  description,
  category,
  rule_type,
  rule_value,
  xp_reward,
  is_active
)
SELECT
  c.title,
  c.description,
  c.category,
  c.rule_type,
  c.rule_value,
  c.xp_reward,
  c.is_active
FROM catalog c
WHERE NOT EXISTS (
  SELECT 1
  FROM public.achievements a
  WHERE a.category = c.category
    AND a.rule_type = c.rule_type
    AND a.rule_value = c.rule_value
);
