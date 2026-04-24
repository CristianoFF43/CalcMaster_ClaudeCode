// ============================================================
// CalcMaster - PaywallPage
// 2 planos: Acesso Mensal | Acesso Anual
// ============================================================

import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useIsMobile } from '@/hooks/useIsMobile'
import AppShell from '@/components/layout/AppShell'
import type { CSSProperties } from 'react'

const CHECKOUT_MONTHLY =
  import.meta.env.VITE_CHECKOUT_URL_MONTHLY
  ?? import.meta.env.VITE_CHECKOUT_URL_PRO
  ?? '#'

const CHECKOUT_ANNUAL =
  import.meta.env.VITE_CHECKOUT_URL_ANNUAL
  ?? import.meta.env.VITE_CHECKOUT_URL_PLUS
  ?? '#'

const PLANS = [
  {
    id: 'pro',
    label: 'Acesso Mensal',
    price: 'R$ 19,90',
    priceNote: '/mês',
    badge: null,
    highlight: false,
    cta: CHECKOUT_MONTHLY,
    ctaLabel: 'Assinar Mensal →',
    features: [
      'Acesso Pro liberado imediatamente',
      'Plus automático após 7 dias ativo',
      'Speed Challenge ilimitado',
      'Revisão espaçada (SM-2)',
      'Acompanhamento completo de progresso',
      'Conquistas premium',
    ],
  },
  {
    id: 'plus',
    label: 'Acesso Anual',
    price: 'R$ 97,90',
    priceNote: '/ano',
    badge: 'MELHOR CUSTO-BENEFÍCIO',
    highlight: true,
    cta: CHECKOUT_ANNUAL,
    ctaLabel: 'Assinar Anual →',
    features: [
      'Acesso Pro liberado imediatamente',
      'Plus automático após 7 dias ativo',
      'Speed Challenge ilimitado',
      'Revisão espaçada (SM-2)',
      'Acompanhamento completo de progresso',
      'Conquistas premium',
      'Economia máxima no ciclo anual',
    ],
  },
]

const ACTIVE_PLAN_LABELS: Record<string, string> = {
  plus: '★ Seu acesso anual está ativo',
  pro: '◈ Seu acesso mensal está ativo',
}

export default function PaywallPage() {
  const { plan } = useAuth()
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const isNarrow = useIsMobile(430)

  if (plan === 'plus' || plan === 'pro') {
    return (
      <AppShell>
        <div style={s.root}>
          <div style={{ ...s.content, maxWidth: 560, padding: isMobile ? '28px 16px 24px' : '56px 24px 32px' }}>
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              style={s.topIconWrap}
            >
              <img
                src="/favicon.svg"
                alt="CalcMaster"
                style={{ ...s.topIcon, width: isMobile ? 36 : 42, height: isMobile ? 36 : 42 }}
              />
            </motion.div>

            <div style={{ ...s.alreadyPaid, padding: isMobile ? '28px 16px' : '56px 36px' }}>
              <div style={{ fontSize: isMobile ? 42 : 52, marginBottom: 10 }}>{plan === 'plus' ? '★' : '◈'}</div>
              <h2 style={{ ...s.alreadyTitle, fontSize: isMobile ? 22 : 26 }}>{ACTIVE_PLAN_LABELS[plan]}</h2>
              <p style={{ fontSize: isMobile ? 14 : 15, color: '#9CA3AF', textAlign: 'center', margin: 0, lineHeight: 1.65 }}>
                Seu conteúdo premium já está desbloqueado.
              </p>
              <button style={s.primaryBtn} onClick={() => navigate('/skill-tree')}>
                Ver Mapa de Técnicas →
              </button>
            </div>

            <div style={s.footerBrand}>
              <img
                src="/logo-calcmaster.png"
                alt="CalcMaster"
                style={{ ...s.footerLogo, width: isMobile ? 170 : 210 }}
              />
            </div>
          </div>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div style={s.root}>
        <div style={{ ...s.content, padding: isMobile ? (isNarrow ? '20px 12px 22px' : '24px 16px 26px') : '48px 24px 34px', gap: isMobile ? 22 : 30 }}>
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            style={s.topIconWrap}
          >
            <img
              src="/favicon.svg"
              alt="Icone CalcMaster"
              style={{ ...s.topIcon, width: isMobile ? 40 : 46, height: isMobile ? 40 : 46 }}
            />
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} style={{ ...s.hero, maxWidth: isMobile ? '100%' : 620 }}>
            <div style={s.heroTag}>CALCMASTER - ACESSO PREMIUM</div>
            <h1 style={{ ...s.heroTitle, fontSize: isMobile ? (isNarrow ? 28 : 32) : 42 }}>
              Escolha seu acesso:
              <br />
              <span style={s.heroAccent}>Mensal ou Anual</span>
            </h1>
            <p style={{ ...s.heroDesc, fontSize: isMobile ? 14.5 : 16 }}>
              Desbloqueie todo o método com apenas duas opções claras.
            </p>
          </motion.div>

          <div style={{ ...s.grid, gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: isMobile ? 12 : 16 }}>
            {PLANS.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                style={{
                  ...s.card,
                  ...(p.highlight ? s.cardHighlight : {}),
                  padding: isMobile ? (isNarrow ? '18px 14px' : '20px 16px') : '24px 20px',
                }}
              >
                {p.highlight && <div style={s.topGlow} />}

                <div style={s.cardHead}>
                  <div style={s.planRow}>
                    <span style={{ ...s.planLabel, ...(p.highlight ? s.planLabelHL : {}) }}>{p.label}</span>
                    {p.badge && <span style={s.badge}>{p.badge}</span>}
                  </div>
                  <div style={s.priceRow}>
                    <span style={{ ...s.price, ...(p.highlight ? s.priceHL : {}), fontSize: isMobile ? 30 : 34 }}>{p.price}</span>
                    <span style={{ ...s.priceNote, fontSize: isMobile ? 13 : 12 }}>{p.priceNote}</span>
                  </div>
                </div>

                <div style={s.features}>
                  {p.features.map((f) => (
                    <div key={f} style={s.featureRow}>
                      <span style={s.checkOn}>✓</span>
                      <span style={s.featTextOn}>{f}</span>
                    </div>
                  ))}
                </div>

                <motion.a
                  href={p.cta}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ ...s.cta, ...(p.highlight ? s.ctaHL : s.ctaSecondary) }}
                  whileHover={{ y: -2, boxShadow: p.highlight ? '0 0 28px rgba(124,58,237,0.6)' : '0 0 12px rgba(124,58,237,0.3)' }}
                  whileTap={{ scale: 0.97 }}
                >
                  {p.ctaLabel}
                </motion.a>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
            style={{ ...s.note, padding: isMobile ? '14px 14px' : '14px 20px', fontSize: isMobile ? 13.5 : 14 }}
          >
            <strong style={{ color: '#F8F8FF' }}>Garantia incondicional de 7 dias</strong> e pagamento no cartão em até 6x.
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            style={s.footerBrand}
          >
            <img
              src="/logo-calcmaster.png"
              alt="CalcMaster"
              style={{ ...s.footerLogo, width: isMobile ? (isNarrow ? 165 : 185) : 230 }}
            />
          </motion.div>

          <button style={s.skipBtn} onClick={() => navigate('/dashboard')}>
            Continuar com plano gratuito
          </button>
        </div>
      </div>
    </AppShell>
  )
}

const s: Record<string, CSSProperties> = {
  root: {
    minHeight: '100vh',
    background: '#0A0A0F',
    color: '#F8F8FF',
    fontFamily: '"Outfit", system-ui, sans-serif',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  content: {
    maxWidth: 920,
    width: '100%',
    padding: '48px 24px 34px',
    display: 'flex',
    flexDirection: 'column',
    gap: 30,
    alignItems: 'center',
  },
  alreadyPaid: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 14,
    background: '#12121A',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: '56px 36px',
  },
  alreadyTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 26,
    fontWeight: 700,
    color: '#F8F8FF',
    margin: 0,
    textAlign: 'center',
  },
  primaryBtn: {
    marginTop: 10,
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF',
    border: '1px solid rgba(167,139,250,0.4)',
    borderRadius: 10,
    padding: '12px 22px',
    fontSize: 15,
    fontWeight: 700,
    fontFamily: '"Outfit", system-ui, sans-serif',
    cursor: 'pointer',
  },
  hero: {
    textAlign: 'center',
  },
  topIconWrap: {
    width: '100%',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: -6,
  },
  topIcon: {
    display: 'block',
    filter: 'drop-shadow(0 0 14px rgba(124,58,237,0.35))',
  },
  heroTag: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 12,
    color: '#A78BFA',
    letterSpacing: '0.13em',
    marginBottom: 12,
    display: 'block',
  },
  heroTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 42,
    fontWeight: 800,
    color: '#F8F8FF',
    margin: '0 0 12px',
    lineHeight: 1.12,
  },
  heroAccent: {
    background: 'linear-gradient(90deg, #7C3AED, #A855F7)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  } as CSSProperties,
  heroDesc: {
    fontSize: 16,
    color: '#9CA3AF',
    lineHeight: 1.7,
    margin: 0,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 16,
    width: '100%',
  },
  card: {
    background: '#12121A',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: '24px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    position: 'relative',
    overflow: 'hidden',
    minWidth: 0,
  },
  cardHighlight: {
    border: '1px solid rgba(124,58,237,0.45)',
    boxShadow: '0 0 40px rgba(124,58,237,0.12)',
  },
  topGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    background: 'linear-gradient(90deg, transparent, rgba(124,58,237,0.8), transparent)',
  },
  cardHead: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  planRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  planLabel: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 11,
    color: '#9CA3AF',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
  },
  planLabelHL: { color: '#C4B5FD' },
  badge: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 9,
    background: 'rgba(124,58,237,0.2)',
    color: '#C4B5FD',
    border: '1px solid rgba(124,58,237,0.3)',
    borderRadius: 4,
    padding: '2px 6px',
    letterSpacing: '0.08em',
  },
  priceRow: { display: 'flex', alignItems: 'baseline', gap: 7, flexWrap: 'wrap' },
  price: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 34,
    fontWeight: 500,
    color: '#E5E7EB',
    lineHeight: 1,
  },
  priceHL: { color: '#F8F8FF' },
  priceNote: { fontSize: 12, color: '#9CA3AF' },
  features: { display: 'flex', flexDirection: 'column', gap: 7, flex: 1 },
  featureRow: { display: 'flex', alignItems: 'flex-start', gap: 8, minWidth: 0 },
  checkOn: { color: '#10B981', fontSize: 13, flexShrink: 0, marginTop: 1 },
  featTextOn: { fontSize: 13.5, color: '#D1D5DB', lineHeight: 1.45 },
  cta: {
    display: 'block',
    textDecoration: 'none',
    textAlign: 'center',
    border: 'none',
    borderRadius: 10,
    padding: '12px 16px',
    fontSize: 14,
    fontWeight: 700,
    fontFamily: '"Outfit", system-ui, sans-serif',
    cursor: 'pointer',
    marginTop: 6,
    transition: 'all 0.2s',
  },
  ctaHL: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF',
    border: '1px solid rgba(167,139,250,0.45)',
  },
  ctaSecondary: {
    background: 'rgba(124,58,237,0.12)',
    color: '#C4B5FD',
    border: '1px solid rgba(124,58,237,0.3)',
  },
  note: {
    width: '100%',
    maxWidth: 760,
    textAlign: 'center',
    background: '#12121A',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: '14px 20px',
    fontSize: 14,
    color: '#9CA3AF',
    lineHeight: 1.6,
  },
  footerBrand: {
    width: '100%',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
    marginBottom: -4,
    padding: '6px 0 2px',
  },
  footerLogo: {
    height: 'auto',
    display: 'block',
    opacity: 0.95,
    filter: 'drop-shadow(0 0 18px rgba(124,58,237,0.28))',
    maxWidth: '82vw',
    objectFit: 'contain',
  },
  skipBtn: {
    background: 'none',
    border: 'none',
    color: '#6B7280',
    fontSize: 13,
    cursor: 'pointer',
    fontFamily: 'inherit',
    textDecoration: 'underline',
  },
}
