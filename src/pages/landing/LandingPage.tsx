// ============================================================
// CalcMaster — Landing Page
// Rota: /  (pública, antes do login)
// ============================================================

import { useNavigate } from 'react-router-dom'
import { motion, type Variants } from 'framer-motion'
import { useIsMobile } from '@/hooks/useIsMobile'

const FADE_UP: Variants = {
  hidden: { opacity: 0, y: 24 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
}

const STAGGER: Variants = {
  hidden: {},
  show:   { transition: { staggerChildren: 0.1 } },
}

const BENEFITS = [
  {
    icon: '⚡',
    title: 'Velocidade Mental',
    desc: 'Calcule 3× mais rápido que uma calculadora. Com técnica, não esforço.',
    color: '#F59E0B',
  },
  {
    icon: '🏆',
    title: 'Vantagem em Concursos',
    desc: 'Questões que levam minutos, resolvidas em segundos. Diferencial real.',
    color: '#7C3AED',
  },
  {
    icon: '🔗',
    title: 'Dois Sistemas Integrados',
    desc: 'Trachtenberg + Matemática Védica. O melhor de cada método em um currículo.',
    color: '#10B981',
  },
  {
    icon: '🧠',
    title: 'Zero Memorização',
    desc: 'Regras lógicas, não decoreba. Você entende o padrão — e nunca mais esquece.',
    color: '#A78BFA',
  },
  {
    icon: '🎮',
    title: 'Progressão Gamificada',
    desc: 'XP, streak, conquistas e mapa de habilidades. Aprender vicia quando é bem feito.',
    color: '#EC4899',
  },
  {
    icon: '📅',
    title: 'Resultado em 21 Dias',
    desc: 'Estrutura pedagógica sequencial. Prática diária de 10 min transforma seu cálculo.',
    color: '#06B6D4',
  },
]

const TESTIMONIALS = [
  {
    quote: 'Em 2 semanas já estava calculando ×11 de cabeça. Nunca achei que fosse possível.',
    name: 'Ana Paula M.',
    tag: 'Aprovada em concurso público',
  },
  {
    quote: 'A gamificação me fez praticar todo dia. Hoje faço contas que antes precisava de calculadora.',
    name: 'Ricardo S.',
    tag: 'Estudante de engenharia',
  },
  {
    quote: 'Método completamente diferente de tudo que já vi. As regras fazem sentido desde o primeiro dia.',
    name: 'Fernanda L.',
    tag: 'Professora de matemática',
  },
]

export default function LandingPage() {
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)
  const sp = (d: string, m: string) => isMobile ? m : d  // shorthand padding helper

  return (
    <div style={styles.root}>
      {/* ── Header ─────────────────────────────────────── */}
      <header style={styles.header}>
        <div
          style={{
            ...styles.headerInner,
            padding: sp('16px 32px', '12px 16px'),
            gap: isNarrow ? 8 : 0,
            flexWrap: isNarrow ? 'wrap' : 'nowrap',
          }}
        >
          <div style={styles.logo} onClick={() => navigate('/')}>
            <img
              src="/logo-calcmaster.png"
              alt="CalcMaster"
              style={{
                ...styles.logoImage,
                width: isMobile ? (isNarrow ? 94 : 112) : 138,
              }}
            />
            <span style={{ ...styles.logoText, fontSize: isMobile ? (isNarrow ? 20 : 24) : 27 }}>
              Calc<span style={styles.logoAccent}>Master</span>
            </span>
          </div>
          <div style={{ ...styles.headerActions, gap: isNarrow ? 6 : isMobile ? 8 : 10, marginLeft: isNarrow ? 'auto' : 0 }}>
            <button
              style={{
                ...styles.headerBtn,
                fontSize: isNarrow ? 13 : isMobile ? 14 : 15,
                padding: isNarrow ? '8px 11px' : isMobile ? '8px 13px' : '9px 16px',
              }}
              onClick={() => navigate('/login')}
            >
              Entrar
            </button>
            <motion.button
              className="upgrade-pulse"
              style={{
                ...styles.headerUpgradeBtn,
                fontSize: isNarrow ? 13 : isMobile ? 14 : 15,
                padding: isNarrow ? '8px 11px' : isMobile ? '8px 13px' : '9px 16px',
              }}
              onClick={() => navigate('/upgrade')}
              whileTap={{ scale: 0.98 }}
            >
              Upgrade
            </motion.button>
          </div>
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────── */}
      <section style={{ ...styles.hero, padding: sp('100px 32px 80px', '56px 16px 40px') }}>
        {/* Glow de fundo */}
        <div style={styles.heroGlow} />

        <motion.div
          style={styles.heroContent}
          initial="hidden"
          animate="show"
          variants={STAGGER}
        >
          <motion.div variants={FADE_UP} style={styles.heroBadge}>
            🚀 Método Trachtenberg + Matemática Védica
          </motion.div>

          <motion.h1 variants={FADE_UP} style={{ ...styles.heroTitle, fontSize: isMobile ? 28 : 52, letterSpacing: isMobile ? '-0.5px' : '-1.5px' }}>
            Calcule mais rápido que uma{' '}
            <span style={styles.heroAccent}>calculadora</span>{' '}
            em 21 dias •{' '}
            <span style={styles.heroAccent2}>sem decorar tabuada</span>
          </motion.h1>

          <motion.p variants={FADE_UP} style={{ ...styles.heroSub, fontSize: isMobile ? 15 : 18 }}>
            O CalcMaster ensina os dois maiores sistemas de cálculo mental do mundo em um único
            currículo gamificado. Você aprende fazendo, não memorizando.
          </motion.p>

          <motion.div variants={FADE_UP} style={styles.heroCtas}>
            <motion.button
              style={styles.ctaPrimary}
              onClick={() => navigate('/login')}
              whileHover={{ boxShadow: '0 0 32px rgba(124,58,237,0.6)', scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Começar agora — é grátis
            </motion.button>
            <button style={styles.ctaSecondary} onClick={() => {
              document.getElementById('beneficios')?.scrollIntoView({ behavior: 'smooth' })
            }}>
              Ver como funciona ↓
            </button>
          </motion.div>

          <motion.div variants={FADE_UP} style={{ ...styles.heroStats, gap: isMobile ? 20 : 40 }}>
            {[
              { value: '25', label: 'técnicas no currículo' },
              { value: '10min', label: 'por dia de prática' },
              { value: '21', label: 'dias para resultados' },
            ].map(s => (
              <div key={s.label} style={styles.heroStat}>
                <span style={styles.heroStatValue}>{s.value}</span>
                <span style={styles.heroStatLabel}>{s.label}</span>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* ── Benefícios ─────────────────────────────────── */}
      <section id="beneficios" style={{ ...styles.section, padding: sp('80px 32px', '48px 16px') }}>
        <div style={styles.sectionInner}>
          <motion.div
            style={styles.sectionHeader}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <p style={styles.sectionTag}>Por que funciona</p>
            <h2 style={{ ...styles.sectionTitle, fontSize: isMobile ? 22 : 36 }}>Tudo que você precisa para calcular como uma máquina</h2>
          </motion.div>

          <motion.div
            style={{ ...styles.benefitsGrid, gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)' }}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-80px' }}
            variants={STAGGER}
          >
            {BENEFITS.map((b) => (
              <motion.div
                key={b.title}
                variants={FADE_UP}
                style={styles.benefitCard}
                whileHover={{ y: -4, borderColor: 'rgba(124,58,237,0.4)', transition: { duration: 0.15 } }}
              >
                <div style={{ ...styles.benefitIcon, color: b.color, background: `${b.color}18` }}>
                  {b.icon}
                </div>
                <h3 style={styles.benefitTitle}>{b.title}</h3>
                <p style={styles.benefitDesc}>{b.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Como funciona ──────────────────────────────── */}
      <section style={{ ...styles.section, background: '#0D0D16', padding: sp('80px 32px', '48px 16px') }}>
        <div style={styles.sectionInner}>
          <motion.div
            style={styles.sectionHeader}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p style={styles.sectionTag}>Método</p>
            <h2 style={{ ...styles.sectionTitle, fontSize: isMobile ? 22 : 36 }}>Aprenda do zero ao domínio em 4 fases</h2>
          </motion.div>

          <div style={{ ...styles.phasesGrid, gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)' }}>
            {[
              { phase: 'F1', name: 'Fundações', desc: 'Vocabulário Trachtenberg, Nikhilam Védico e verificação por Beejank.', color: '#7C3AED' },
              { phase: 'F2', name: 'Expansão', desc: 'Multiplicadores ×5 a ×12. Nikhilam multiplicação e Ekanyunena.', color: '#A855F7' },
              { phase: 'F3', name: 'Integração', desc: 'Multiplicadores avançados, Urdhva 2×2 e quadrados de números.', color: '#C084FC' },
              { phase: 'F4', name: 'Domínio', desc: 'Dois mãos, 3×3, divisão e aplicações reais em concursos.', color: '#E879F9' },
            ].map((p, i) => (
              <motion.div
                key={p.phase}
                style={{ ...styles.phaseCard, borderColor: `${p.color}30` }}
                initial={{ opacity: 0, x: i % 2 === 0 ? -20 : 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
              >
                <div style={{ ...styles.phaseBadge, color: p.color, background: `${p.color}15`, borderColor: `${p.color}30` }}>
                  {p.phase}
                </div>
                <div>
                  <h3 style={{ ...styles.phaseName, color: p.color }}>{p.name}</h3>
                  <p style={styles.phaseDesc}>{p.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Prova social ───────────────────────────────── */}
      <section style={{ ...styles.section, padding: sp('80px 32px', '48px 16px') }}>
        <div style={styles.sectionInner}>
          <motion.div
            style={styles.sectionHeader}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p style={styles.sectionTag}>Resultados reais</p>
            <h2 style={{ ...styles.sectionTitle, fontSize: isMobile ? 22 : 36 }}>Quem já calcula como máquina</h2>
          </motion.div>

          <motion.div
            style={{ ...styles.testimonialsGrid, gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)' }}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            variants={STAGGER}
          >
            {TESTIMONIALS.map((t) => (
              <motion.div key={t.name} variants={FADE_UP} style={styles.testimonialCard}>
                <div style={styles.testimonialQuote}>"{t.quote}"</div>
                <div style={styles.testimonialAuthor}>
                  <div style={styles.testimonialAvatar}>
                    {t.name.charAt(0)}
                  </div>
                  <div>
                    <div style={styles.testimonialName}>{t.name}</div>
                    <div style={styles.testimonialTag}>{t.tag}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── CTA final ──────────────────────────────────── */}
      <section style={{ ...styles.ctaSection, padding: sp('100px 32px', '60px 16px') }}>
        <div style={styles.ctaGlow} />
        <motion.div
          style={styles.ctaContent}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 style={{ ...styles.ctaTitle, fontSize: isMobile ? 26 : 40 }}>
            Pronto para calcular mais rápido que uma calculadora?
          </h2>
          <p style={styles.ctaSub}>
            Comece agora gratuitamente. Sem cartão de crédito.
          </p>
          <motion.button
            style={styles.ctaPrimary}
            onClick={() => navigate('/login')}
            whileHover={{ boxShadow: '0 0 40px rgba(124,58,237,0.7)', scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            Começar gratuitamente →
          </motion.button>
        </motion.div>
      </section>

      {/* ── Footer ─────────────────────────────────────── */}
      <footer style={styles.footer}>
        <div style={styles.footerInner}>
          <div style={styles.footerLogo}>
            <img
              src="/logo-calcmaster.png"
              alt="CalcMaster"
              style={{ ...styles.footerLogoImage, width: isMobile ? 116 : 132 }}
            />
          </div>
          <div style={styles.footerLinks}>
            <a
              href="/termos"
              target="_blank"
              rel="noopener noreferrer"
              style={{ ...styles.footerLink, textDecoration: 'none' }}
            >
              Termos de Uso
            </a>
            <span style={styles.footerSep}>·</span>
            <a
              href="/privacidade"
              target="_blank"
              rel="noopener noreferrer"
              style={{ ...styles.footerLink, textDecoration: 'none' }}
            >
              Política de Privacidade
            </a>
            <span style={styles.footerSep}>·</span>
            <span style={styles.footerLink} onClick={() => navigate('/login')}>Entrar</span>
          </div>
          <p style={styles.footerCopy}>© {new Date().getFullYear()} CalcMaster. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  )
}

// ─── Estilos ─────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  root: {
    background: '#0A0A0F',
    color: '#F8F8FF',
    fontFamily: '"Outfit", system-ui, sans-serif',
    minHeight: '100dvh',
    overflowX: 'hidden',
  },

  // Header
  header: {
    position: 'sticky',
    top: 0,
    zIndex: 100,
    background: 'rgba(10,10,15,0.85)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid rgba(255,255,255,0.06)',
  },
  headerInner: {
    maxWidth: 1100,
    margin: '0 auto',
    padding: '16px 32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    cursor: 'pointer',
  },
  logoImage: {
    width: 138,
    maxWidth: '100%',
    height: 'auto',
    display: 'block',
    background: 'transparent',
  },
  logoText: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 27,
    fontWeight: 800,
    color: '#F8F8FF',
    letterSpacing: '-0.7px',
    lineHeight: 1,
  },
  logoAccent: { color: '#A78BFA' },
  headerBtn: {
    background: 'rgba(124,58,237,0.15)',
    border: '1px solid rgba(124,58,237,0.4)',
    borderRadius: 10,
    color: '#A78BFA',
    fontSize: 15,
    fontWeight: 600,
    padding: '9px 16px',
    cursor: 'pointer',
    fontFamily: 'inherit',
    transition: 'all 0.2s',
  },
  headerUpgradeBtn: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    border: '1px solid rgba(167,139,250,0.35)',
    borderRadius: 10,
    color: '#F8F8FF',
    fontSize: 15,
    fontWeight: 700,
    padding: '9px 16px',
    cursor: 'pointer',
    fontFamily: 'inherit',
    transition: 'all 0.2s',
  },

  // Hero
  hero: {
    position: 'relative',
    padding: '100px 32px 80px',
    display: 'flex',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute',
    top: -80,
    left: '50%',
    transform: 'translateX(-50%)',
    width: 700,
    height: 500,
    background: 'radial-gradient(ellipse at center, rgba(124,58,237,0.18) 0%, transparent 70%)',
    pointerEvents: 'none',
  },
  heroContent: {
    maxWidth: 780,
    textAlign: 'center',
    position: 'relative',
    zIndex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 24,
  },
  heroBadge: {
    display: 'inline-block',
    background: 'rgba(124,58,237,0.12)',
    border: '1px solid rgba(124,58,237,0.3)',
    borderRadius: 100,
    padding: '6px 16px',
    fontSize: 13,
    color: '#A78BFA',
    fontWeight: 500,
  },
  heroTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 52,
    fontWeight: 800,
    color: '#F8F8FF',
    lineHeight: 1.15,
    letterSpacing: '-1.5px',
    margin: 0,
  },
  heroAccent: {
    background: 'linear-gradient(135deg, #7C3AED, #A855F7)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  heroAccent2: {
    background: 'linear-gradient(135deg, #A855F7, #EC4899)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  heroSub: {
    fontSize: 18,
    color: '#9CA3AF',
    lineHeight: 1.7,
    maxWidth: 580,
    margin: 0,
  },
  heroCtas: {
    display: 'flex',
    gap: 12,
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  ctaPrimary: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    border: 'none',
    borderRadius: 12,
    color: '#F8F8FF',
    fontSize: 16,
    fontWeight: 700,
    padding: '14px 28px',
    cursor: 'pointer',
    fontFamily: 'inherit',
    boxShadow: '0 0 24px rgba(124,58,237,0.4)',
    transition: 'all 0.2s',
    letterSpacing: '0.01em',
  },
  ctaSecondary: {
    background: 'none',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: 12,
    color: '#9CA3AF',
    fontSize: 15,
    fontWeight: 500,
    padding: '13px 24px',
    cursor: 'pointer',
    fontFamily: 'inherit',
    transition: 'all 0.2s',
  },
  heroStats: {
    display: 'flex',
    gap: 40,
    alignItems: 'center',
    paddingTop: 8,
  },
  heroStat: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 2,
  },
  heroStatValue: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 28,
    fontWeight: 800,
    color: '#7C3AED',
    letterSpacing: '-0.5px',
    lineHeight: 1,
  },
  heroStatLabel: {
    fontSize: 13,
    color: '#9CA3AF',
  },

  // Sections
  section: {
    padding: '80px 32px',
  },
  sectionInner: {
    maxWidth: 1100,
    margin: '0 auto',
  },
  sectionHeader: {
    textAlign: 'center',
    marginBottom: 48,
  },
  sectionTag: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 12,
    fontWeight: 600,
    color: '#7C3AED',
    letterSpacing: '0.15em',
    textTransform: 'uppercase',
    margin: '0 0 12px',
  },
  sectionTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 36,
    fontWeight: 800,
    color: '#F8F8FF',
    margin: 0,
    letterSpacing: '-0.5px',
    lineHeight: 1.2,
  },

  // Benefits
  benefitsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 16,
  },
  benefitCard: {
    background: '#12121A',
    border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: 18,
    padding: '24px 22px',
    transition: 'all 0.2s',
    cursor: 'default',
  },
  benefitIcon: {
    fontSize: 28,
    width: 52,
    height: 52,
    borderRadius: 12,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    flexShrink: 0,
  } as React.CSSProperties,
  benefitTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 17,
    fontWeight: 700,
    color: '#F8F8FF',
    margin: '0 0 8px',
    letterSpacing: '-0.2px',
  },
  benefitDesc: {
    fontSize: 14,
    color: '#9CA3AF',
    lineHeight: 1.65,
    margin: 0,
  },

  // Phases
  phasesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 16,
  },
  phaseCard: {
    background: '#12121A',
    border: '1px solid',
    borderRadius: 16,
    padding: '22px 24px',
    display: 'flex',
    alignItems: 'flex-start',
    gap: 16,
  },
  phaseBadge: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 12,
    fontWeight: 700,
    padding: '4px 10px',
    borderRadius: 8,
    border: '1px solid',
    flexShrink: 0,
    letterSpacing: '0.05em',
  },
  phaseName: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 16,
    fontWeight: 700,
    margin: '0 0 6px',
  },
  phaseDesc: {
    fontSize: 14,
    color: '#9CA3AF',
    lineHeight: 1.6,
    margin: 0,
  },

  // Testimonials
  testimonialsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 16,
  },
  testimonialCard: {
    background: '#12121A',
    border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: 18,
    padding: '24px 22px',
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  testimonialQuote: {
    fontSize: 15,
    color: '#D1D5DB',
    lineHeight: 1.7,
    fontStyle: 'italic',
    flex: 1,
  },
  testimonialAuthor: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  testimonialAvatar: {
    width: 38,
    height: 38,
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #7C3AED, #A855F7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 15,
    fontWeight: 700,
    color: '#F8F8FF',
    flexShrink: 0,
  } as React.CSSProperties,
  testimonialName: {
    fontSize: 14,
    fontWeight: 600,
    color: '#F8F8FF',
  },
  testimonialTag: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 2,
  },

  // CTA section
  ctaSection: {
    position: 'relative',
    padding: '100px 32px',
    textAlign: 'center',
    overflow: 'hidden',
  },
  ctaGlow: {
    position: 'absolute',
    inset: 0,
    background: 'radial-gradient(ellipse at center, rgba(124,58,237,0.2) 0%, transparent 65%)',
    pointerEvents: 'none',
  },
  ctaContent: {
    position: 'relative',
    zIndex: 1,
    maxWidth: 600,
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 20,
  },
  ctaTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 40,
    fontWeight: 800,
    color: '#F8F8FF',
    margin: 0,
    letterSpacing: '-0.8px',
    lineHeight: 1.2,
  },
  ctaSub: {
    fontSize: 16,
    color: '#9CA3AF',
    margin: 0,
  },

  // Footer
  footer: {
    background: '#0D0D16',
    borderTop: '1px solid rgba(255,255,255,0.06)',
    padding: '32px',
  },
  footerInner: {
    maxWidth: 1100,
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 12,
  },
  footerLogo: {
    display: 'flex',
    alignItems: 'center',
  },
  footerLogoImage: {
    width: 132,
    maxWidth: '100%',
    height: 'auto',
    display: 'block',
    background: 'transparent',
  },
  footerLinks: {
    display: 'flex',
    gap: 8,
    alignItems: 'center',
  },
  footerLink: {
    fontSize: 14,
    color: '#9CA3AF',
    cursor: 'pointer',
    transition: 'color 0.15s',
  },
  footerSep: { color: '#4B5563', fontSize: 13 },
  footerCopy: {
    fontSize: 13,
    color: '#6B7280',
    margin: 0,
  },
}

