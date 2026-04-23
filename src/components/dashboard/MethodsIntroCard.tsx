// ============================================================
// CalcMaster — MethodsIntroCard
// Seção introdutória sobre Trachtenberg e Matemática Védica
// Expansível/colapsável — estado persistido em localStorage
// ============================================================

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useIsMobile } from '@/hooks/useIsMobile'

type Tab = 'trachtenberg' | 'vedic'

const CONTENT = {
  trachtenberg: {
    label: 'Trachtenberg',
    emoji: '⚙️',
    accentColor: '#7c3aed',
    accentBg: 'rgba(124,58,237,0.12)',
    accentBorder: 'rgba(124,58,237,0.35)',
    historia: {
      title: 'A História',
      text: `Jakow Trachtenberg (1888–1953) foi um engenheiro e matemático russo de origem judaica. Durante a Segunda Guerra Mundial foi preso em campos de concentração nazistas, incluindo Mauthausen — privado de papel, caneta e qualquer material. Para não enlouquecer, refugiou-se na mente: desenvolveu um sistema completo de cálculo mental baseado em padrões simples e regras algorítmicas.

Após escapar e refugiar-se em Zurique, fundou o Instituto Matemático de Zurique, onde ensinou seu método a crianças com dificuldades em matemática, obtendo resultados surpreendentes. Sua história e seu sistema foram documentados no livro "The Trachtenberg Speed System of Basic Mathematics" (1960), traduzido para mais de uma dezena de idiomas.`,
    },
    metodo: {
      title: 'O Método',
      text: `O sistema Trachtenberg é uma coleção de algoritmos para multiplicação mental — cada multiplicador (×2 a ×12) tem sua própria sequência de passos, baseada em apenas dois elementos: o dígito atual e o seu vizinho imediato à direita.

Quatro conceitos fundamentais sustentam todo o sistema:`,
      conceitos: [
        { nome: 'Vizinho', def: 'O dígito imediatamente à direita de cada posição (o mais à direita tem vizinho = 0).' },
        { nome: 'Leading Zero', def: 'Um zero imaginário adicionado à esquerda antes de qualquer cálculo — fecha o resultado.' },
        { nome: 'Meio-Vizinho', def: 'O vizinho dividido por 2 com descarte do decimal (7÷2 = 3, não 3,5).' },
        { nome: 'Regra do Ímpar (+5)', def: 'Se o dígito atual for ímpar (1,3,5,7,9), some +5 ao resultado daquela posição.' },
      ],
      fechamento: `Com esses quatro blocos você realiza todas as multiplicações de ×3 a ×12 sem tabuada e sem calculadora.`,
    },
  },
  vedic: {
    label: 'Matemática Védica',
    emoji: '🕉️',
    accentColor: '#0ea5e9',
    accentBg: 'rgba(14,165,233,0.10)',
    accentBorder: 'rgba(14,165,233,0.30)',
    historia: {
      title: 'A História',
      text: `A Matemática Védica foi sistematizada pelo monge e estudioso indiano Sri Bharati Krishna Tirthaji (1884–1960), doutor em Matemática e Sânscrito pela Universidade de Allahabad. Após anos de estudo dos textos védicos — especialmente o Atharvaveda — ele afirmou ter derivado 16 Sutras (aforismos em sânscrito) que encapsulam todo o conhecimento matemático.

O livro "Vedic Mathematics" foi publicado postumamente em 1965 pela Banaras Hindu University e gerou interesse mundial. Embora historiadores questionem a origem estritamente védica dos sutras, o valor pedagógico do sistema é amplamente reconhecido: ele revela a estrutura interna dos números e transforma operações complexas em insights elegantes.`,
    },
    metodo: {
      title: 'O Método',
      text: `A Matemática Védica opera por sutras — frases curtas que funcionam como princípios universais. Cada sutra resolve não um, mas múltiplos tipos de problemas. O CalcMaster ensina os principais:`,
      conceitos: [
        { nome: 'Nikhilam', def: 'Complemento em relação à base (potência de 10). Multiplica números próximos de 10, 100, 1000 com desvios mínimos.' },
        { nome: 'Ekadhikena', def: '"Um a mais" — calcula quadrados de qualquer número terminado em 5 em segundos.' },
        { nome: 'Beejank', def: 'Raiz digital como checksum — verifica mentalmente se um resultado está errado.' },
        { nome: 'Urdhva-Tiryagbhyam', def: '"Verticalmente e em cruz" — multiplicação universal de N×N dígitos em passos cruzados.' },
      ],
      fechamento: `Cada sutra é um atalho que revela por que os números se comportam como se comportam — não apenas como calculá-los.`,
    },
  },
} as const

export default function MethodsIntroCard() {
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)

  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    try { return !localStorage.getItem('cm_intro_seen') } catch { return true }
  })
  const [tab, setTab] = useState<Tab>('trachtenberg')

  const collapse = () => {
    setIsExpanded(false)
    try { localStorage.setItem('cm_intro_seen', '1') } catch {}
  }

  const content = CONTENT[tab]
  const hPad = isNarrow ? 14 : isMobile ? 18 : 24

  return (
    <motion.div
      animate={isExpanded ? {
        boxShadow: 'none',
      } : {
        boxShadow: [
          '0 0 0px rgba(124,58,237,0)',
          '0 0 14px rgba(124,58,237,0.35)',
          '0 0 0px rgba(124,58,237,0)',
        ],
      }}
      transition={isExpanded ? { duration: 0 } : {
        duration: 2.4,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      style={{
        background: '#18181b',
        border: '1px solid #3f3f46',
        borderRadius: 14,
        overflow: 'hidden',
      }}
    >
      {/* ── Cabeçalho (sempre visível) ── */}
      <button
        onClick={() => isExpanded ? collapse() : setIsExpanded(true)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: `${isMobile ? 14 : 16}px ${hPad}px`,
          background: 'transparent', border: 'none', cursor: 'pointer',
          borderBottom: isExpanded ? '1px solid #27272a' : 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 18 }}>📖</span>
          <div style={{ textAlign: 'left' }}>
            <p style={{ color: '#e4e4e7', fontSize: isMobile ? 14 : 15, fontWeight: 700, margin: 0 }}>
              Sobre os Métodos
            </p>
            <p style={{ color: '#71717a', fontSize: 12, margin: 0, marginTop: 1 }}>
              Trachtenberg · Matemática Védica — história, técnicas e conceitos
            </p>
          </div>
        </div>
        <motion.span
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          style={{ color: '#71717a', fontSize: 18, lineHeight: 1, flexShrink: 0 }}
        >
          ▾
        </motion.span>
      </button>

      {/* ── Conteúdo expansível ── */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="intro-content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            {/* Tab bar */}
            <div style={{
              display: 'flex', gap: 0,
              borderBottom: '1px solid #27272a',
            }}>
              {(['trachtenberg', 'vedic'] as Tab[]).map(t => {
                const c = CONTENT[t]
                const active = tab === t
                return (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    style={{
                      flex: 1, padding: isMobile ? '10px 8px' : '12px 16px',
                      background: active ? c.accentBg : 'transparent',
                      border: 'none', borderBottom: active ? `2px solid ${c.accentColor}` : '2px solid transparent',
                      color: active ? '#fff' : '#71717a',
                      fontSize: isMobile ? 13 : 14, fontWeight: active ? 700 : 400,
                      cursor: 'pointer', transition: 'all 0.15s',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    }}
                  >
                    <span>{c.emoji}</span>
                    <span>{c.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Tab content */}
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                style={{ padding: `${isMobile ? 18 : 24}px ${hPad}px` }}
              >
                {/* História */}
                <Section title={content.historia.title} accentColor={content.accentColor}>
                  {content.historia.text.split('\n\n').map((p, i) => (
                    <p key={i} style={{ color: '#a1a1aa', fontSize: isMobile ? 14 : 14.5, lineHeight: 1.7, margin: 0, marginBottom: i < 1 ? 12 : 0 }}>
                      {p}
                    </p>
                  ))}
                </Section>

                <div style={{ height: 1, background: '#27272a', margin: `${isMobile ? 18 : 22}px 0` }} />

                {/* O Método */}
                <Section title={content.metodo.title} accentColor={content.accentColor}>
                  <p style={{ color: '#a1a1aa', fontSize: isMobile ? 14 : 14.5, lineHeight: 1.7, marginBottom: 16 }}>
                    {content.metodo.text}
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {content.metodo.conceitos.map(c => (
                      <div
                        key={c.nome}
                        style={{
                          background: content.accentBg,
                          border: `1px solid ${content.accentBorder}`,
                          borderRadius: 8, padding: isMobile ? '10px 14px' : '12px 16px',
                        }}
                      >
                        <span style={{ color: '#fff', fontSize: isMobile ? 13 : 14, fontWeight: 700 }}>
                          {c.nome}
                        </span>
                        <span style={{ color: '#a1a1aa', fontSize: isMobile ? 13 : 14 }}>
                          {' — '}{c.def}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p style={{ color: '#71717a', fontSize: isMobile ? 13 : 14, lineHeight: 1.6, marginTop: 14, marginBottom: 0, fontStyle: 'italic' }}>
                    {content.metodo.fechamento}
                  </p>
                </Section>
              </motion.div>
            </AnimatePresence>

            {/* Explore Mais — compartilhado entre as duas abas */}
            <div style={{
              borderTop: '1px solid #27272a',
              padding: `${isMobile ? 16 : 20}px ${hPad}px`,
              background: 'rgba(39,39,42,0.4)',
            }}>
              <p style={{ color: '#e4e4e7', fontSize: isMobile ? 13 : 14, fontWeight: 700, marginBottom: 12 }}>
                🔎 Explore além do app
              </p>
              <p style={{ color: '#71717a', fontSize: isMobile ? 13 : 13.5, lineHeight: 1.65, marginBottom: 14 }}>
                O CalcMaster ensina os fundamentos, mas o aprendizado verdadeiro vai além. Você pode complementar com fontes externas — a internet é uma aliada poderosa:
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: isNarrow ? '1fr' : 'repeat(2, 1fr)', gap: 10 }}>
                {[
                  { icon: '📚', title: 'Livros', desc: '"The Trachtenberg Speed System" (Cutler & McShane) · "Vedic Mathematics" (Tirthaji)' },
                  { icon: '▶️', title: 'YouTube', desc: 'Busque "Trachtenberg method" ou "Vedic math tricks" — há centenas de tutoriais gratuitos.' },
                  { icon: '🌐', title: 'Wikipedia', desc: 'Artigos detalhados sobre "Trachtenberg system" e "Vedic mathematics" em português e inglês.' },
                  { icon: '💡', title: 'Seu olhar crítico', desc: 'Questione, compare métodos, teste velocidades. Cada pessoa encontra seu próprio estilo de calcular.' },
                ].map(item => (
                  <div key={item.title} style={{
                    background: '#27272a', borderRadius: 8,
                    padding: isMobile ? '10px 12px' : '12px 14px',
                    display: 'flex', gap: 10, alignItems: 'flex-start',
                  }}>
                    <span style={{ fontSize: 18, flexShrink: 0 }}>{item.icon}</span>
                    <div>
                      <p style={{ color: '#e4e4e7', fontSize: 13, fontWeight: 600, margin: 0, marginBottom: 3 }}>{item.title}</p>
                      <p style={{ color: '#71717a', fontSize: 12.5, margin: 0, lineHeight: 1.5 }}>{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p style={{ color: '#52525b', fontSize: 12, marginTop: 14, marginBottom: 0, textAlign: 'center' }}>
                Fechar esta seção não a apaga — use o botão acima para reabrir a qualquer momento.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function Section({ title, accentColor, children }: {
  title: string
  accentColor: string
  children: React.ReactNode
}) {
  return (
    <div>
      <p style={{
        color: accentColor, fontSize: 11, fontWeight: 700,
        letterSpacing: '0.1em', textTransform: 'uppercase',
        marginBottom: 10,
      }}>
        {title}
      </p>
      {children}
    </div>
  )
}
