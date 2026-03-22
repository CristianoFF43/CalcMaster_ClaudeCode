# CLAUDE.md — CalcMaster
## Contexto permanente do projeto para Claude Code

---

## O QUE É ESTE PROJETO

CalcMaster é uma plataforma web gamificada que ensina o Método Trachtenberg e a Matemática Védica por meio de micro-lições progressivas, prática adaptativa e mecânicas de engajamento inspiradas no Duolingo.

**Posicionamento único:** Primeiro produto no mundo a combinar Trachtenberg e Matemática Védica em experiência unificada, com currículo integrado que ensina o aluno a escolher a técnica mais rápida para cada situação.

**Proposta de valor:** "Aprenda a calcular mais rápido que uma calculadora em 21 dias — sem decorar tabuada."

---

## STACK TÉCNICA OBRIGATÓRIA

- **Frontend:** React + TypeScript + Vite
- **Estilização:** Tailwind CSS + shadcn/ui customizado
- **Animações:** Framer Motion
- **Banco de dados:** Supabase Postgres (conta externa — variáveis de ambiente)
- **Autenticação:** Supabase Auth com Magic Link EXCLUSIVAMENTE — sem Firebase, sem senha
- **Storage:** Supabase Storage
- **Backend:** Supabase Edge Functions (Deno) para webhooks
- **Deploy:** Vercel

### Variáveis de ambiente obrigatórias
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```
A Service Role Key JAMAIS deve aparecer no frontend — somente nas Edge Functions.

---

## DESIGN SYSTEM — REGRAS ABSOLUTAS

### Paleta de cores (dark mode como padrão)
```
Background principal:  #0A0A0F
Background cards:      #12121A
Borda cards:           rgba(255,255,255,0.08)
Cor primária/ação:     #7C3AED  (roxo vibrante)
Cor sucesso/acerto:    #10B981  (verde esmeralda)
Cor erro:              #EF4444
Cor streak/alerta:     #F59E0B  (âmbar)
Texto primário:        #F8F8FF
Texto secundário:      #9CA3AF
```

### Tipografia
- Família: Inter ou Space Grotesk (Google Fonts)
- Hierarquia: 32px título / 20px subtítulo / 16px corpo / 14px secundário

### Componentes
- Cards: border-radius 16px + glassmorphism sutil
- Botão primário: gradiente roxo → violeta com hover luminoso
- Barra de XP: animação de preenchimento fluido (não instantâneo)
- Streak badge: ícone de fogo com animação CSS
- Skill tree: nodes circulares com linhas conectoras — estilo constelação/RPG

### Animações obrigatórias (Framer Motion)
- XP ganho: número flutua da lição para a barra de XP
- Acerto: pulso verde + partículas (< 400ms)
- Erro: shake horizontal + borda vermelha (< 300ms)
- Conquista desbloqueada: modal dramático + confetti
- Level up: tela de celebração fullscreen (< 2s)
- Módulo concluído: estrela acesa na skill tree

### O app NÃO deve parecer
- Chatbot ou assistente de IA genérico
- App educacional infantil com cores saturadas
- Dashboard corporativo frio
- Cópia visual do Duolingo

---

## REGRAS PEDAGÓGICAS — MÉTODO TRACHTENBERG

### Conceitos fundamentais (presentes em TODAS as regras)
- **Vizinho:** dígito imediatamente à DIREITA do dígito sendo processado. Para o último dígito à direita, vizinho = 0
- **Leading zero:** sempre adicionar 0 antes do primeiro dígito (ex: 3241 → 03241)
- **Direção:** SEMPRE da DIREITA para a ESQUERDA
- **Meio-vizinho:** divisão inteira do vizinho por 2, arredondando para baixo
- **Regra do ímpar (+5):** quando uma regra usa meio-vizinho E o dígito ATUAL for ímpar, somar 5

### Regras de multiplicação — algoritmos completos

#### ×11: Some o dígito ao seu vizinho
`resultado = dígito + vizinho + carry`
- Exemplo: 34×11 → (4+0)=4 | (3+4)=7 | (0+3)=3 → 374
- Caso com carry: 75×11 → (5+0)=5 | (7+5)=12→escreve 2 carry 1 | (0+7+1)=8 → 825
- **CRÍTICO:** O exercício DEVE incluir casos com carry (soma ≥ 10). Números como 75, 87, 96 são obrigatórios na prática.

#### ×12: Dobre o dígito, some o vizinho
`resultado = (2 × dígito) + vizinho + carry`

#### ×6: Some o dígito com o meio-vizinho. Se ímpar, +5
`resultado = dígito + ⌊vizinho/2⌋ + (5 se dígito ímpar) + carry`

#### ×7: Dobre o dígito, some o meio-vizinho. Se ímpar, +5
`resultado = (2 × dígito) + ⌊vizinho/2⌋ + (5 se dígito ímpar) + carry`

#### ×5: Apenas meio-vizinho. Se ímpar, +5. Dígito não entra no cálculo
`resultado = ⌊vizinho/2⌋ + (5 se dígito ímpar) + carry`

#### ×9: Subtração complementar
- Mais à direita: `10 − dígito`
- Meio: `(9 − dígito) + vizinho + carry`
- Leading zero: `vizinho − 1 + carry`

#### ×8: Complemento dobrado
- Mais à direita: `(10 − dígito) × 2`
- Meio: `(9 − dígito) × 2 + vizinho + carry`
- Leading zero: `vizinho − 2 + carry`

#### ×4: Complemento + meio-vizinho + regra do ímpar
- Mais à direita: `(10 − dígito) + ⌊vizinho/2⌋ + (5 se ímpar)`
- Meio: `(9 − dígito) + ⌊vizinho/2⌋ + (5 se ímpar) + carry`

#### ×3: TODAS as habilidades combinadas (mais complexa)
- Mais à direita: `(10 − dígito) × 2 + ⌊vizinho/2⌋ + (5 se ímpar)`
- Meio: `(9 − dígito) × 2 + ⌊vizinho/2⌋ + (5 se ímpar) + carry`

### Sequência pedagógica obrigatória
```
×11 → ×12 → ×6 → ×7 → ×5 → ×9 → ×8 → ×4 → ×3
```
Cada regra só deve ser ensinada depois que a anterior estiver dominada.

### Erros mais comuns (feedback deve ser específico)
1. Esquecer a regra +5 quando o dígito é ímpar
2. Confundir "subtrair de 10" (primeiro dígito) com "subtrair de 9" (demais)
3. Perder carries
4. Processar da esquerda para direita (direção errada)
5. Ignorar casos com carry no ×11 (ex: 75×11, 87×11, 96×11)

---

## REGRAS PEDAGÓGICAS — MATEMÁTICA VÉDICA

### Técnicas por ordem de ensino

#### Nikhilam complemento (base)
Complemento em relação à potência de 10 mais próxima.
- 7 → complemento 3 (em relação a 10)
- 93 → complemento 7 (em relação a 100)
- 997 → complemento 3 (em relação a 1000)

#### Ekadhikena Purvena — quadrados terminados em 5
Para N5²: esquerda = N×(N+1) | direita = 25 (sempre)
- 35² → 3×4=12 | 25 → 1.225
- 65² → 6×7=42 | 25 → 4.225
- 125² → 12×13=156 | 25 → 15.625

#### Ekanyunena Purvena — multiplicação por 9/99/999
- Esquerda = multiplicando − 1
- Direita = complemento Nikhilam do multiplicando
- 78×99 → esquerda=77 | direita=22 → 7.722
- 345×999 → esquerda=344 | direita=655 → 344.655

#### Nikhilam multiplicação (ambos abaixo da base)
- Desvios negativos em relação à base
- Esquerda = qualquer número + desvio do outro
- Direita = produto dos desvios
- 97×96 (base 100): desvios -3,-4 → esquerda=93 | direita=12 → 9.312

#### Urdhva-Tiryagbhyam — vertical e cruzado (2×2)
Para ab × cd:
- Passo 1: b×d
- Passo 2: a×d + b×c
- Passo 3: a×c
- Exemplo: 46×73 → 6×3=18(escreve 8,c1) | 4×3+6×7=54+1=55(escreve 5,c5) | 4×7+5=33 → 3.358

#### Yaavadunam — quadrados perto de bases
- Esquerda = número ± desvio (aplica desvio novamente)
- Direita = desvio²
- 98² (base 100, desvio -2): esquerda=96 | direita=04 → 9.604
- 103² (base 100, desvio +3): esquerda=106 | direita=09 → 10.609

---

## GERAÇÃO DE EXERCÍCIOS — REGRAS CRÍTICAS

### O gerador de exercícios DEVE:
1. **Gerar números aleatórios a cada sessão** — NUNCA hardcodar os mesmos números
2. **Cobrir todos os casos da regra**, incluindo casos com carry
3. **Aumentar dificuldade progressivamente** por estágio:
   - Estágio 2: números simples, sem carry ou carry óbvio
   - Estágio 3: inclui casos com carry obrigatoriamente
   - Estágio 4: números de 3+ dígitos, múltiplos carries
   - Estágio 5: mistura de técnicas

### Para ×11 especificamente, o pool de números DEVE incluir:
- Sem carry: 34, 45, 23, 12, 21, 43, 32 (soma dos dígitos < 10)
- Com carry: 75, 87, 96, 68, 59, 77, 88, 99, 65, 76 (soma dos dígitos ≥ 10)
- 3 dígitos: 234, 456, 123, 347 (sem carry) | 275, 387, 496 (com carry)

### O exercício de tipo "fill_step" DEVE:
- Mostrar o algoritmo passo a passo
- Pedir para preencher UM passo específico, não a resposta final
- Variar qual passo é pedido (não sempre o mesmo)

### Feedback de erro DEVE ser específico:
- "Você esqueceu de somar 5 porque o dígito 7 é ímpar"
- "O vizinho de 4 nesta posição é 3, não 0"
- "Lembre: quando a soma passa de 9, escreva só o último dígito e carregue 1"

---

## ESTRUTURA DE GAMIFICAÇÃO

### XP por ação
| Ação | XP |
|------|-----|
| Completar lição (estágio 2 ou 3) | +20 |
| Completar módulo inteiro | +50 |
| Acerto perfeito (100%) | +15 bônus |
| Speed challenge | +30 |
| Bater personal best | +20 bônus |
| Sessão de revisão | +25 |
| Streak diário | +10 × multiplicador |
| Conquista desbloqueada | +100 |

### Multiplicadores de streak
| Streak | Multiplicador |
|--------|--------------|
| 1–6 dias | 1× |
| 7–13 dias | 1,5× |
| 14–29 dias | 2× |
| 30+ dias | 3× |

### Níveis
| Nível | XP | Título |
|-------|-----|--------|
| 1 | 0 | Iniciante |
| 2 | 200 | Calculador |
| 3 | 500 | Veloz |
| 4 | 1.000 | Estrategista |
| 5 | 2.000 | Expert |
| 6 | 4.000 | Mestre |
| 7 | 8.000 | Grão-Mestre |
| 8 | 15.000 | Lenda |

### Critérios de maestria (todos obrigatórios)
1. Acurácia ≥ 90% nos últimos 20 exercícios
2. Tempo de resposta ≤ 1,5× do tempo alvo
3. Consistência em 3 sessões separadas
4. Performance mantida após gap de 7 dias
5. Acerto ≥ 80% em sessão mista com outras técnicas

---

## MODELO DE DADOS — TABELAS SUPABASE

```sql
-- profiles (espelho de auth.users)
id UUID PK | display_name TEXT | email TEXT | plan TEXT DEFAULT 'free'
xp_total INT DEFAULT 0 | level INT DEFAULT 1
streak_current INT DEFAULT 0 | streak_max INT DEFAULT 0
streak_freeze_count INT DEFAULT 0 | last_activity_date DATE
onboarding_done BOOLEAN DEFAULT false

-- user_roles
user_id UUID | role TEXT ('user','admin') | PK(user_id, role)

-- entitlements (acesso pago)
id UUID | user_id UUID | email TEXT NOT NULL
provider TEXT ('cakto','hotmart','kiwify','ticto','stripe')
external_order_id TEXT | status TEXT | starts_at TIMESTAMPTZ | ends_at TIMESTAMPTZ
UNIQUE(provider, external_order_id)

-- modules
id UUID | title TEXT | phase INT (1-4) | order_index INT
system TEXT ('trachtenberg','vedic','mixed') | multiplier TEXT
is_free BOOLEAN | is_published BOOLEAN | xp_reward INT DEFAULT 50

-- lessons
id UUID | module_id UUID | title TEXT | stage INT (1-5) | order_index INT
xp_reward INT DEFAULT 20 | is_published BOOLEAN

-- exercises
id UUID | lesson_id UUID
type TEXT ('step_by_step','fill_step','full_answer','technique_pick','speed')
question_data JSONB | difficulty INT (1-5) | order_index INT

-- user_progress
id UUID | user_id UUID | module_id UUID | lesson_id UUID
status TEXT ('locked','available','in_progress','completed','mastered')
accuracy NUMERIC | best_time INT | attempts INT
UNIQUE(user_id, lesson_id)

-- spaced_repetition
id UUID | user_id UUID | module_id UUID
interval_days INT DEFAULT 1 | ease_factor NUMERIC DEFAULT 2.5
repetitions INT DEFAULT 0 | next_review_at DATE | last_accuracy NUMERIC
UNIQUE(user_id, module_id)

-- xp_transactions
id UUID | user_id UUID | amount INT | reason TEXT | reference_id UUID

-- achievements
id UUID | title TEXT | description TEXT | category TEXT | rule_type TEXT
rule_value INT | xp_reward INT DEFAULT 100 | is_active BOOLEAN

-- user_achievements
user_id UUID | achievement_id UUID | unlocked_at TIMESTAMPTZ
PK(user_id, achievement_id)

-- audit_logs
id UUID | actor_id UUID | action TEXT | entity TEXT | entity_id UUID | meta JSONB
```

---

## RLS — POLÍTICAS OBRIGATÓRIAS

```sql
-- profiles: só o próprio usuário
USING (id = auth.uid())

-- user_progress, xp_transactions, spaced_repetition, user_achievements:
USING (user_id = auth.uid())

-- modules/lessons leitura:
USING (
  is_published = true AND (
    is_free = true OR
    EXISTS (SELECT 1 FROM entitlements e
            WHERE e.email = auth.email() AND e.status = 'active')
  )
)

-- audit_logs: somente admin
USING (EXISTS (SELECT 1 FROM user_roles ur
               WHERE ur.user_id = auth.uid() AND ur.role = 'admin'))
```

---

## FLUXO DE PAGAMENTO (WEBHOOKS)

```
1. Usuário compra na Cakto/Hotmart/Kiwify
2. Provider dispara webhook POST /functions/v1/webhook-payment
3. Edge Function:
   a. Valida assinatura HMAC do provider
   b. Verifica idempotência (UNIQUE constraint)
   c. Upsert em entitlements (status=active)
   d. Se usuário não existe: supabase.auth.admin.inviteUserByEmail(email)
   e. Se existe: atualiza profiles.plan = 'premium'
   f. Registra em audit_logs
4. Usuário recebe Magic Link por e-mail
5. Clica → autenticado → onboarding → acesso liberado
```

---

## CURRÍCULO COMPLETO — 4 FASES

### Fase 1 — Fundações (parcialmente gratuita)
- Módulo 1: Vocabulário Trachtenberg
- Módulo 2: Trachtenberg ×11 (COM casos de carry obrigatórios)
- Módulo 3: Trachtenberg ×12
- Módulo 4: Védica — Nikhilam Complemento
- Módulo 5: Védica — Ekadhikena (quadrados ×5)

### Fase 2 — Expansão (premium)
- Módulo 6: Trachtenberg ×6
- Módulo 7: Trachtenberg ×7
- Módulo 8: Trachtenberg ×5
- Módulo 9: Védica — Nikhilam Multiplicação
- Módulo 10: Védica — Ekanyunena (×99/999)
- Módulo 11: Védica — Beejank (verificação)

### Fase 3 — Integração (premium)
- Módulo 12: Trachtenberg ×9
- Módulo 13: Trachtenberg ×8
- Módulo 14: Trachtenberg ×4
- Módulo 15: Trachtenberg ×3
- Módulo 16: Védica — Urdhva-Tiryagbhyam 2×2
- Módulo 17: Védica — Yaavadunam
- Módulo 18: Desafios mistos

### Fase 4 — Domínio (premium)
- Módulo 19: Trachtenberg — Método das Duas Mãos
- Módulo 20: Trachtenberg — Adição Rápida
- Módulo 21: Védica — Urdhva-Tiryagbhyam 3×3
- Módulo 22: Divisão (ambos os sistemas)
- Módulo 23: Competições de velocidade
- Módulo 24: Aplicações reais (finanças, concursos)

---

## REGRAS DE DESENVOLVIMENTO

1. **Nunca hardcodar exercícios** — todo exercício deve ser gerado dinamicamente
2. **Nunca repetir os mesmos números** em exercícios consecutivos da mesma sessão
3. **Feedback sempre específico** — nunca apenas "errado", sempre explicar o porquê
4. **Carry é obrigatório** — todo módulo deve ter exercícios com e sem carry
5. **Progressão real entre estágios** — estágio 3 deve ser visivelmente mais difícil que estágio 2
6. **RLS em todas as tabelas** sem exceção
7. **Service Role Key nunca no frontend**
8. **Magic Link é a única forma de autenticação** — sem senha, sem Firebase
9. **Supabase externo** — usar variáveis de ambiente, não o Supabase interno da Lovable
10. **Dark mode como padrão** — não negociável

---

## REFERÊNCIA RÁPIDA DE COMANDOS

```bash
# Iniciar servidor de desenvolvimento
npm run dev

# Rodar migrations Supabase
supabase db push

# Deploy Vercel
vercel --prod

# Verificar tipos TypeScript
npm run type-check
```
