-- ============================================================
-- CalcMaster — Seed: 12 Conquistas iniciais
-- ============================================================

INSERT INTO public.achievements (title, description, category, rule_type, rule_value, xp_reward) VALUES

-- Conclusão
('Primeira Faísca',
 'Complete sua primeira lição e dê o primeiro passo para calcular mais rápido que uma calculadora.',
 'completion', 'lessons_complete', 1, 100),

-- Streak
('Sequência de 3',
 'Mantenha um streak de 3 dias consecutivos de prática.',
 'streak', 'streak_days', 3, 100),

('Uma Semana Sólida',
 '7 dias seguidos. Você está construindo um hábito real.',
 'streak', 'streak_days', 7, 200),

('Sem Descanso',
 '14 dias de prática consecutiva. Sua mente está ficando mais rápida.',
 'streak', 'streak_days', 14, 350),

('Mês Completo',
 '30 dias ininterruptos. Poucos chegam aqui. Você é diferente.',
 'streak', 'streak_days', 30, 500),

-- Técnica
('Mestre do ×11',
 'Domine completamente a multiplicação por 11, incluindo todos os casos com carry.',
 'technique', 'module_mastered', 1, 150),

('Dois Sistemas',
 'Inicie módulos em Trachtenberg e Matemática Védica. Você está integrando dois mundos.',
 'technique', 'systems_started', 2, 200),

-- Velocidade
('Velocista',
 'Complete seu primeiro Speed Challenge. O relógio começou a correr.',
 'speed', 'speed_challenge_complete', 1, 100),

('Recorde Pessoal',
 'Bata seu próprio recorde em um Speed Challenge. Você é sua maior competição.',
 'speed', 'personal_best', 1, 150),

-- Acurácia
('Perfeição',
 'Acerte 100% em 5 lições consecutivas. Sem erros, sem desculpas.',
 'accuracy', 'perfect_lessons_streak', 5, 250),

-- XP
('Mil Pontos',
 'Acumule 1.000 XP. Você está no caminho para a maestria.',
 'xp', 'xp_total', 1000, 200),

-- Conclusão de fase
('Fase 1 Conquistada',
 'Complete toda a Fase 1 — Fundações. Você domina os conceitos base de dois sistemas de cálculo mental.',
 'completion', 'phase_complete', 1, 300);
