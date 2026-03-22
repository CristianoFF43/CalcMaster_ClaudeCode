// ============================================================
// CalcMaster — PaywallPage (Bloco 3)
// 3 planos: Iniciante (grátis) | Pro (mensal) | Plus (vitalício)
// ============================================================

import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import AppShell from '@/components/layout/AppShell'
import type { CSSProperties } from 'react'

const CHECKOUT_PRO  = import.meta.env.VITE_CHECKOUT_URL_PRO  ?? '#'
const CHECKOUT_PLUS = import.meta.env.VITE_CHECKOUT_URL_PLUS ?? '#'

const PLANS = [
  {
    id: 'started',
    label: 'Iniciante',
    price: 'Grátis',
    priceNote: 'para sempre',
    badge: null,
    highlight: false,
    features: [
      { ok: true,  text: '5 módulos gratuitos' },
      { ok: true,  text: 'Vocabulário Trachtenberg' },
      { ok: true,  text: 'Técnicas ×11 e ×12' },
      { ok: true,  text: 'Nikhilam Complemento' },
      { ok: false, text: 'Todos os 25 módulos' },
      { ok: false, text: 'Speed Challenges' },
      { ok: false, text: 'Revisão espaçada (SM-2)' },
      { ok: false, text: 'Conquistas exclusivas' },
    ],
    cta: null,
    ctaLabel: 'Plano atual',
  },
  {
    id: 'pro',
    label: 'Pro',
    price: 'R$ 47',
    priceNote: '/mês',
    badge: null,
    highlight: false,
    features: [
      { ok: true,  text: 'Todos os 25 módulos' },
      { ok: true,  text: 'Speed Challenges ilimitados' },
      { ok: true,  text: 'Revisão espaçada (SM-2)' },
      { ok: true,  text: 'Histórico detalhado' },
      { ok: true,  text: 'Conquistas exclusivas' },
      { ok: false, text: 'Acesso vitalício' },
      { ok: false, text: 'Migração automática para Plus' },
      { ok: false, text: 'Novos módulos para sempre' },
    ],
    cta: CHECKOUT_PRO,
    ctaLabel: 'Assinar Pro →',
  },
  {
    id: 'plus',
    label: 'Plus',
    price: 'R$ 97',
    priceNote: 'pagamento único',
    badge: 'MELHOR ESCOLHA',
    highlight: true,
    features: [
      { ok: true,  text: 'Todos os 25 módulos' },
      { ok: true,  text: 'Speed Challenges ilimitados' },
      { ok: true,  text: 'Revisão espaçada (SM-2)' },
      { ok: true,  text: 'Histórico detalhado' },
      { ok: true,  text: 'Conquistas exclusivas' },
      { ok: true,  text: 'Acesso vitalício' },
      { ok: true,  text: 'Migração automática de Pro' },
      { ok: true,  text: 'Novos módulos para sempre' },
    ],
    cta: CHECKOUT_PLUS,
    ctaLabel: 'Garantir Plus →',
  },
]

const PLAN_LABELS: Record<string, string> = {
  plus: '★ Você já é Plus!',
  pro:  '◈ Você já é Pro!',
}

export default function PaywallPage() {
  const { plan } = useAuth()
  const navigate = useNavigate()

  if (plan === 'plus' || plan === 'pro') {
    return (
      <AppShell>
        <div style={s.root}>
          <div style={s.alreadyPaid}>
            <div style={{ fontSize: 52, marginBottom: 12 }}>{plan === 'plus' ? '★' : '◈'}</div>
            <h2 style={s.alreadyTitle}>{PLAN_LABELS[plan]}</h2>
            <p style={{ fontSize: 14, color: '#9CA3AF', textAlign: 'center', margin: 0 }}>
              {plan === 'plus'
                ? 'Todos os módulos estão desbloqueados para você.'
                : 'Você tem acesso a todos os módulos. Após 7 dias, seu plano migra automaticamente para Plus.'}
            </p>
            <button style={s.primaryBtn} onClick={() => navigate('/skill-tree')}>
              Ver Mapa de Técnicas →
            </button>
          </div>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div style={s.root}>
        <div style={s.content}>
          {/* Hero */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={s.hero}>
            <div style={s.heroTag}>CALCMASTER — PLANOS</div>
            <h1 style={s.heroTitle}>
              Escolha seu<br />
              <span style={s.heroAccent}>nível de acesso</span>
            </h1>
            <p style={s.heroDesc}>
              Do vocabulário ao domínio completo — cada plano desbloqueia um nível do sistema.
            </p>
          </motion.div>

          {/* Cards */}
          <div style={s.grid}>
            {PLANS.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                style={{ ...s.card, ...(p.highlight ? s.cardHighlight : {}) }}
              >
                {p.highlight && <div style={s.topGlow} />}

                {/* Header */}
                <div style={s.cardHead}>
                  <div style={s.planRow}>
                    <span style={{ ...s.planLabel, ...(p.highlight ? s.planLabelHL : {}) }}>
                      {p.label}
                    </span>
                    {p.badge && <span style={s.badge}>{p.badge}</span>}
                  </div>
                  <div style={s.priceRow}>
                    <span style={{ ...s.price, ...(p.highlight ? s.priceHL : {}) }}>{p.price}</span>
                    <span style={s.priceNote}>{p.priceNote}</span>
                  </div>
                </div>

                {/* Features */}
                <div style={s.features}>
                  {p.features.map(f => (
                    <div key={f.text} style={s.featureRow}>
                      <span style={f.ok ? s.checkOn : s.checkOff}>{f.ok ? '✓' : '○'}</span>
                      <span style={f.ok ? s.featTextOn : s.featTextOff}>{f.text}</span>
                    </div>
                  ))}
                </div>

                {/* CTA */}
                {p.cta ? (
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
                ) : (
                  <div style={s.ctaCurrent}>
                    {plan === 'started' && p.id === 'started' ? '✓ Plano atual' : p.ctaLabel}
                  </div>
                )}

                {p.id === 'plus' && (
                  <p style={s.guarantee}>🔒 Pagamento seguro · Acesso imediato</p>
                )}
                {p.id === 'pro' && (
                  <p style={s.guarantee}>↑ Migra para Plus automaticamente após 7 dias</p>
                )}
              </motion.div>
            ))}
          </div>

          {/* Nota Pro→Plus */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            style={s.note}
          >
            💡 <strong style={{ color: '#F8F8FF' }}>Pro → Plus automático:</strong>{' '}
            quem assina o Pro é migrado automaticamente para o Plus após 7 dias, sem custo adicional.
          </motion.div>

          <button style={s.skipBtn} onClick={() => navigate('/dashboard')}>
            Continuar com o plano Iniciante
          </button>
        </div>
      </div>
    </AppShell>
  )
}

const s: Record<string, CSSProperties> = {
  root: {
    minHeight: '100vh', background: '#0A0A0F', color: '#F8F8FF',
    fontFamily: '"Outfit", system-ui, sans-serif',
    display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
  },
  content: {
    maxWidth: 860, width: '100%', padding: '48px 24px',
    display: 'flex', flexDirection: 'column', gap: 32, alignItems: 'center',
  },
  alreadyPaid: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16,
    padding: 56, maxWidth: 380,
  },
  alreadyTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 26, fontWeight: 700, color: '#F8F8FF', margin: 0,
  },
  primaryBtn: {
    marginTop: 8,
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF', border: 'none', borderRadius: 10,
    padding: '12px 28px', fontSize: 15, fontWeight: 600,
    fontFamily: '"Outfit", system-ui, sans-serif', cursor: 'pointer',
  },
  hero: { textAlign: 'center', maxWidth: 500 },
  heroTag: {
    fontFamily: '"DM Mono", monospace', fontSize: 11,
    color: '#7C3AED', letterSpacing: '0.15em', marginBottom: 12, display: 'block',
  },
  heroTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 38, fontWeight: 800, color: '#F8F8FF',
    margin: '0 0 14px', lineHeight: 1.1,
  },
  heroAccent: {
    background: 'linear-gradient(90deg, #7C3AED, #A855F7)',
    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
  } as CSSProperties,
  heroDesc: { fontSize: 15, color: '#9CA3AF', lineHeight: 1.7, margin: 0 },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 16, width: '100%',
  },
  card: {
    background: '#12121A',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 20, padding: '24px 20px',
    display: 'flex', flexDirection: 'column', gap: 16,
    position: 'relative', overflow: 'hidden',
  },
  cardHighlight: {
    border: '1px solid rgba(124,58,237,0.45)',
    boxShadow: '0 0 40px rgba(124,58,237,0.12)',
  },
  topGlow: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 1,
    background: 'linear-gradient(90deg, transparent, rgba(124,58,237,0.8), transparent)',
  },
  cardHead: { display: 'flex', flexDirection: 'column', gap: 6 },
  planRow: { display: 'flex', alignItems: 'center', gap: 8 },
  planLabel: {
    fontFamily: '"DM Mono", monospace', fontSize: 11,
    color: '#6B7280', letterSpacing: '0.1em', textTransform: 'uppercase' as const,
  },
  planLabelHL: { color: '#A855F7' },
  badge: {
    fontFamily: '"DM Mono", monospace', fontSize: 9,
    background: 'rgba(124,58,237,0.2)', color: '#A855F7',
    border: '1px solid rgba(124,58,237,0.3)', borderRadius: 4,
    padding: '2px 6px', letterSpacing: '0.1em',
  },
  priceRow: { display: 'flex', alignItems: 'baseline', gap: 6 },
  price: {
    fontFamily: '"DM Mono", monospace', fontSize: 28, fontWeight: 500, color: '#4B5563',
  },
  priceHL: { color: '#F8F8FF' },
  priceNote: { fontSize: 12, color: '#6B7280' },
  features: { display: 'flex', flexDirection: 'column', gap: 7, flex: 1 },
  featureRow: { display: 'flex', alignItems: 'flex-start', gap: 8 },
  checkOn:  { color: '#10B981', fontSize: 13, flexShrink: 0, marginTop: 1 },
  checkOff: { color: '#374151', fontSize: 13, flexShrink: 0 },
  featTextOn:  { fontSize: 13, color: '#D1D5DB', lineHeight: 1.4 },
  featTextOff: { fontSize: 13, color: '#374151', lineHeight: 1.4 },
  cta: {
    display: 'block', textDecoration: 'none', textAlign: 'center' as const,
    border: 'none', borderRadius: 10,
    padding: '12px 16px', fontSize: 14, fontWeight: 700,
    fontFamily: '"Outfit", system-ui, sans-serif', cursor: 'pointer',
    marginTop: 4, transition: 'all 0.2s',
  },
  ctaHL: {
    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    color: '#F8F8FF',
  },
  ctaSecondary: {
    background: 'rgba(124,58,237,0.12)',
    color: '#A78BFA',
    border: '1px solid rgba(124,58,237,0.3)',
  },
  ctaCurrent: {
    textAlign: 'center' as const, fontSize: 13, color: '#4B5563',
    padding: '12px 16px', marginTop: 4,
    background: 'rgba(255,255,255,0.03)',
    borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.05)',
  },
  guarantee: {
    fontSize: 11, color: '#6B7280', textAlign: 'center' as const, margin: 0,
  },
  note: {
    maxWidth: 560, textAlign: 'center' as const,
    background: '#12121A', border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: 12, padding: '14px 20px',
    fontSize: 13, color: '#9CA3AF', lineHeight: 1.6,
  },
  skipBtn: {
    background: 'none', border: 'none', color: '#4B5563',
    fontSize: 13, cursor: 'pointer', fontFamily: 'inherit',
    textDecoration: 'underline',
  },
}
