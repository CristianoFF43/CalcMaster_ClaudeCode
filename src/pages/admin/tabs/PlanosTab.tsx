// ============================================================
// CalcMaster — Admin: Planos Tab
// Escopo dinâmico de módulos por plano (lido do banco) + gestão de usuários
// ============================================================

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { logAudit } from '@/lib/audit'
import { adminSetUserAccess } from '@/lib/admin-access'
import { CURRICULUM, PHASE_LABELS } from '@/constants/curriculum'
import { resolveEffectivePlan } from '@/lib/subscription-access'
import { useIsMobile } from '@/hooks/useIsMobile'

type PlanTier = 'started' | 'pro' | 'plus'

interface UserPlan {
  id: string
  email: string
  display_name: string | null
  plan: string
  subscription_status: string | null
  subscription_started_at: string | null
  subscription_expires_at: string | null
  xp_total: number
  level: number
  created_at: string
  last_activity_date: string | null
}

interface DbModuleSlim {
  phase: number
  order_index: number
  min_plan: PlanTier
}

const PLAN_CFG: Record<PlanTier, { label: string; sublabel: string; color: string; bg: string; border: string; glow: string }> = {
  started: { label: 'Started', sublabel: 'Gratuito',          color: '#9CA3AF', bg: 'rgba(107,114,128,0.12)', border: 'rgba(107,114,128,0.35)', glow: 'rgba(107,114,128,0.12)' },
  pro:     { label: 'Pro',     sublabel: 'Intermediário',      color: '#A78BFA', bg: 'rgba(124,58,237,0.12)',  border: 'rgba(124,58,237,0.35)',  glow: 'rgba(124,58,237,0.2)'   },
  plus:    { label: 'Plus',    sublabel: 'Acesso completo',    color: '#F59E0B', bg: 'rgba(245,158,11,0.12)',  border: 'rgba(245,158,11,0.35)',  glow: 'rgba(245,158,11,0.15)'  },
}

function fmtDate(iso: string | null) {
  if (!iso) return '—'
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`
}

// Mapa de módulos do currículo com índice global
const CURRICULUM_MAP = CURRICULUM.map((c, i) => ({ ...c, globalIdx: i + 1 }))

// Quais módulos um plano acessa (cumulative: acessa tudo com min_plan <= tier)
const PLAN_ORDER: PlanTier[] = ['started', 'pro', 'plus']
function planIncludes(modulePlan: PlanTier, userPlan: PlanTier): boolean {
  return PLAN_ORDER.indexOf(modulePlan) <= PLAN_ORDER.indexOf(userPlan)
}

export default function PlanosTab() {
  const isCompact = useIsMobile(1024)
  const [users, setUsers]           = useState<UserPlan[]>([])
  const [dbMods, setDbMods]         = useState<DbModuleSlim[]>([])
  const [loading, setLoading]       = useState(true)
  const [changing, setChanging]     = useState<string | null>(null)
  const [search, setSearch]         = useState('')
  const [planFilter, setPlanFilter] = useState<string>('all')
  const [openPlan, setOpenPlan]     = useState<PlanTier | null>(null)
  const [dau, setDau]               = useState(0)
  const [completed, setCompleted]   = useState(0)
  const [adminId, setAdminId]       = useState<string | null>(null)

  async function fetchAll() {
    setLoading(true)
    const today = new Date().toISOString().slice(0, 10)
    const [profilesRes, progressRes, modsRes] = await Promise.all([
      (supabase as any)
        .from('profiles')
        .select('id, email, display_name, plan, subscription_status, subscription_started_at, subscription_expires_at, xp_total, level, created_at, last_activity_date')
        .order('created_at', { ascending: false })
        .limit(300),
      (supabase as any)
        .from('user_progress')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'completed'),
      (supabase as any)
        .from('modules')
        .select('phase, order_index, min_plan'),
    ])
    const profiles = (profilesRes.data as UserPlan[]) ?? []
    setUsers(profiles)
    setDau(profiles.filter(p => p.last_activity_date === today).length)
    setCompleted((progressRes.count as number) ?? 0)
    setDbMods((modsRes.data as DbModuleSlim[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    fetchAll()
    supabase.auth.getUser().then(({ data }) => setAdminId(data.user?.id ?? null))
  }, [])

  async function changePlan(userId: string, plan: PlanTier) {
    setChanging(userId)
    const fromPlan = users.find(u => u.id === userId)?.plan ?? 'started'
    try {
      await adminSetUserAccess(userId, plan)
      const action = PLAN_ORDER.indexOf(plan) > PLAN_ORDER.indexOf(fromPlan as PlanTier) ? 'promote' : 'update'
      await logAudit(adminId, action, 'profiles', userId, { from: fromPlan, to: plan })
      await fetchAll()
    } finally {
      setChanging(null)
    }
  }

  // Resolve min_plan de cada módulo do currículo (DB ou fallback)
  const dbModMap = new Map<string, PlanTier>()
  dbMods.forEach(m => dbModMap.set(`${m.phase}-${m.order_index}`, m.min_plan))

  const resolvedMods = CURRICULUM_MAP.map(c => ({
    ...c,
    minPlan: dbModMap.get(`${c.phase}-${c.orderIndex}`) ??
      (c.globalIdx <= 5 ? 'started' : c.globalIdx <= 16 ? 'pro' : 'plus') as PlanTier,
  }))

  // Stats
  const counts = {
    total:   users.length,
    started: users.filter(u => resolveEffectivePlan(u) === 'started').length,
    pro:     users.filter(u => resolveEffectivePlan(u) === 'pro').length,
    plus:    users.filter(u => resolveEffectivePlan(u) === 'plus').length,
  }
  const conversion = counts.total > 0
    ? Math.round(((counts.pro + counts.plus) / counts.total) * 100)
    : 0

  const filtered = users.filter(u => {
    const ms = u.email?.toLowerCase().includes(search.toLowerCase()) ||
      (u.display_name ?? '').toLowerCase().includes(search.toLowerCase())
    return ms && (planFilter === 'all' || resolveEffectivePlan(u) === planFilter)
  })

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif' }}>

      {/* Cabeçalho */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 22, color: '#F8F8FF', margin: '0 0 4px', fontWeight: 700 }}>
          Planos
        </h2>
        <p style={{ fontSize: 13, color: '#9CA3AF', margin: 0 }}>
          Escopo de cada plano é definido na aba Conteúdo · altere lá para refletir aqui
        </p>
      </div>

      {/* ── Cards de plano expandíveis ── */}
      <div style={{ display: 'grid', gridTemplateColumns: isCompact ? '1fr' : 'repeat(3, 1fr)', gap: 14, marginBottom: 32 }}>
        {(['started', 'pro', 'plus'] as PlanTier[]).map(tier => {
          const cfg     = PLAN_CFG[tier]
          const isOpen  = openPlan === tier
          // Módulos acessíveis para este tier
          const access  = resolvedMods.filter(m => planIncludes(m.minPlan as PlanTier, tier))
          // Exclusivos deste tier (min_plan === tier)
          const excl    = resolvedMods.filter(m => m.minPlan === tier)
          const userCnt = counts[tier]

          return (
            <div key={tier} style={{
              background: '#12121A',
              border: `1px solid ${isOpen ? cfg.border : 'rgba(255,255,255,0.07)'}`,
              borderRadius: 16, overflow: 'hidden',
              boxShadow: isOpen ? `0 0 24px ${cfg.glow}` : 'none',
              transition: 'border-color 0.2s, box-shadow 0.2s',
            }}>
              {/* Header card */}
              <div
                onClick={() => setOpenPlan(isOpen ? null : tier)}
                style={{ padding: '18px 20px', cursor: 'pointer', background: isOpen ? cfg.bg : 'transparent', borderBottom: `1px solid ${isOpen ? cfg.border : 'rgba(255,255,255,0.06)'}` }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                      <span style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 18, fontWeight: 700, color: cfg.color }}>{cfg.label}</span>
                      <span style={{ fontSize: 11, color: '#6B7280', background: 'rgba(255,255,255,0.06)', padding: '1px 7px', borderRadius: 4 }}>{cfg.sublabel}</span>
                    </div>
                    <p style={{ fontSize: 12, color: '#9CA3AF', margin: 0 }}>
                      {access.length} módulos acessíveis · {excl.length} exclusivos deste plano
                    </p>
                  </div>
                  <span style={{ color: '#6B7280', fontSize: 13 }}>{isOpen ? '▲' : '▼'}</span>
                </div>

                {/* Mini stats */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {[
                    { label: 'módulos', value: access.length, color: cfg.color },
                    { label: 'exclusivos', value: excl.length, color: cfg.color },
                    { label: 'usuários', value: userCnt, color: cfg.color },
                  ].map(s => (
                    <div key={s.label} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: '7px 10px' }}>
                      <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 18, fontWeight: 600, color: s.color, lineHeight: 1 }}>{s.value}</div>
                      <div style={{ fontSize: 11, color: '#6B7280', marginTop: 3 }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lista de módulos expandida */}
              {isOpen && (
                <div style={{ padding: '14px 20px 18px' }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', letterSpacing: 1, textTransform: 'uppercase', margin: '0 0 12px', fontFamily: '"DM Mono", monospace' }}>
                    Conteúdo incluído (configurado em Conteúdo)
                  </p>

                  {([1, 2, 3, 4] as const).map(phase => {
                    const phaseMods = access.filter(m => m.phase === phase)
                    if (phaseMods.length === 0) return null
                    return (
                      <div key={phase} style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 11, color: '#7C3AED', fontWeight: 700, fontFamily: '"DM Mono", monospace', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 5 }}>
                          Fase {phase} — {PHASE_LABELS[phase]}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                          {phaseMods.map(m => {
                            const isExcl = (m.minPlan as PlanTier) === tier
                            const mc = PLAN_CFG[m.minPlan as PlanTier]
                            return (
                              <div key={m.globalIdx} style={{
                                display: 'flex', alignItems: 'center', gap: 8,
                                padding: '4px 8px', borderRadius: 6,
                                background: isExcl ? cfg.bg : 'rgba(255,255,255,0.03)',
                                border: isExcl ? `1px solid ${cfg.border}` : '1px solid transparent',
                              }}>
                                <span style={{ fontFamily: '"DM Mono", monospace', fontSize: 11, fontWeight: 700, color: mc.color, flexShrink: 0 }}>
                                  #{String(m.globalIdx).padStart(2,'0')}
                                </span>
                                <span style={{ fontSize: 12, color: '#D1D5DB', flex: 1 }}>{m.title}</span>
                                <span style={{ fontSize: 11, color: '#6B7280', flexShrink: 0, fontFamily: '"DM Mono", monospace' }}>{m.xpReward}xp</span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}

                  {/* Módulos bloqueados */}
                  {(() => {
                    const locked = resolvedMods.filter(m => !planIncludes(m.minPlan as PlanTier, tier))
                    if (!locked.length) return null
                    return (
                      <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                        <div style={{ fontSize: 11, color: '#4B5563', fontFamily: '"DM Mono", monospace', marginBottom: 5 }}>
                          BLOQUEADOS — {locked.length} módulos (exigem plano superior)
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {locked.map(m => (
                            <span key={m.globalIdx} style={{ fontSize: 11, fontFamily: '"DM Mono", monospace', color: '#4B5563', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', padding: '2px 7px', borderRadius: 4 }}>
                              #{String(m.globalIdx).padStart(2,'0')}
                            </span>
                          ))}
                        </div>
                      </div>
                    )
                  })()}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* ── Métricas ── */}
      <div style={{ display: 'grid', gridTemplateColumns: isCompact ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: 10, marginBottom: 24 }}>
        {[
          { label: 'Total usuários', value: counts.total, color: '#F8F8FF' },
          { label: 'Conversão paga', value: `${conversion}%`, color: '#10B981' },
          { label: 'DAU hoje',       value: dau, color: '#60A5FA' },
          { label: 'Lições feitas',  value: completed, color: '#C4B5FD' },
        ].map(c => (
          <div key={c.label} style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: '14px 18px' }}>
            <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 24, fontWeight: 500, color: c.color, lineHeight: 1 }}>{c.value}</div>
            <div style={{ fontSize: 12, color: '#9CA3AF', marginTop: 4 }}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* ── Barra de distribuição ── */}
      <div style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '18px 22px', marginBottom: 24 }}>
        <h3 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 12, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: 2, margin: '0 0 14px', fontWeight: 700 }}>
          Distribuição de Usuários por Plano
        </h3>
        {(['started', 'pro', 'plus'] as PlanTier[]).map(p => {
          const cnt = counts[p]
          const pct = counts.total > 0 ? (cnt / counts.total) * 100 : 0
          const cfg = PLAN_CFG[p]
          return (
            <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <div style={{ width: 52, fontFamily: '"DM Mono", monospace', fontSize: 12, color: cfg.color, textAlign: 'right' }}>{cfg.label}</div>
              <div style={{ flex: 1, background: 'rgba(255,255,255,0.05)', borderRadius: 4, height: 8, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: cfg.color, borderRadius: 4, transition: 'width 0.5s ease' }} />
              </div>
              <div style={{ width: 72, fontFamily: '"DM Mono", monospace', fontSize: 12, color: cfg.color }}>
                {cnt} ({Math.round(pct)}%)
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Gestão de usuários ── */}
      <div style={{ marginBottom: 14 }}>
        <h3 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 15, fontWeight: 700, color: '#F8F8FF', margin: '0 0 12px' }}>
          Gestão Individual
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['all', 'started', 'pro', 'plus'] as const).map(f => (
              <button key={f} onClick={() => setPlanFilter(f)} style={{
                padding: '5px 14px', borderRadius: 8, fontSize: 12, cursor: 'pointer',
                fontFamily: '"Outfit", system-ui, sans-serif', fontWeight: 600,
                background: planFilter === f ? 'rgba(124,58,237,0.2)' : 'transparent',
                border: planFilter === f ? '1px solid rgba(124,58,237,0.5)' : '1px solid rgba(255,255,255,0.1)',
                color: planFilter === f ? '#A78BFA' : '#9CA3AF',
              }}>
                {f === 'all'
                  ? `Todos (${counts.total})`
                  : `${PLAN_CFG[f as PlanTier].label} (${counts[f as PlanTier]})`}
              </button>
            ))}
          </div>
          <input
            type="text" placeholder="Buscar por e-mail ou nome..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#F8F8FF', fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 14, padding: '8px 13px', width: isCompact ? '100%' : 240, outline: 'none' }}
          />
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
          <div style={{ width: 36, height: 36, border: '3px solid rgba(124,58,237,0.3)', borderTopColor: '#7C3AED', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
        </div>
      ) : isCompact ? (
        <div style={{ display: 'grid', gap: 12 }}>
          {filtered.length === 0 ? (
            <div style={{ padding: '32px 16px', textAlign: 'center', color: '#6B7280', fontSize: 13 }}>
              Nenhum usuário encontrado.
            </div>
          ) : filtered.map(u => {
            const tier = resolveEffectivePlan(u)
            const cfg  = PLAN_CFG[tier]
            return (
              <div key={u.id} style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#9CA3AF', wordBreak: 'break-word' }}>{u.email}</div>
                    {u.display_name && <div style={{ fontSize: 14, color: '#F8F8FF', fontWeight: 600, marginTop: 4 }}>{u.display_name}</div>}
                  </div>
                  <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}>
                    {cfg.label}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginBottom: 12 }}>
                  {[
                    { label: 'XP', value: (u.xp_total ?? 0).toLocaleString('pt-BR') },
                    { label: 'Nível', value: String(u.level ?? 1) },
                    { label: 'Cadastro', value: fmtDate(u.created_at) },
                    { label: 'Última atividade', value: fmtDate(u.last_activity_date) },
                  ].map(item => (
                    <div key={item.label} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 10, padding: '9px 10px' }}>
                      <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 4 }}>{item.label}</div>
                      <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#F8F8FF', wordBreak: 'break-word' }}>{item.value}</div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(['started', 'pro', 'plus'] as PlanTier[]).filter(p => p !== tier).map(p => {
                    const isDowngrade = PLAN_ORDER.indexOf(p) < PLAN_ORDER.indexOf(tier)
                    const planMeta = PLAN_CFG[p]
                    const btnColor  = isDowngrade ? '#EF4444' : planMeta.color
                    const btnBg     = isDowngrade ? 'rgba(239,68,68,0.1)' : planMeta.bg
                    const btnBorder = isDowngrade ? 'rgba(239,68,68,0.35)' : planMeta.border
                    const arrow     = isDowngrade ? '↓' : '↑'
                    return (
                      <button
                        key={p}
                        onClick={() => {
                          if (isDowngrade && !window.confirm(`Rebaixar ${u.email} para ${planMeta.label}?`)) return
                          changePlan(u.id, p)
                        }}
                        disabled={changing === u.id}
                        style={{ padding: '7px 10px', borderRadius: 9, cursor: changing === u.id ? 'not-allowed' : 'pointer', opacity: changing === u.id ? 0.5 : 1, fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 12, fontWeight: 600, background: btnBg, color: btnColor, border: `1px solid ${btnBorder}` }}
                      >
                        {changing === u.id ? '...' : `${arrow} ${planMeta.label}`}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="table-scroll" style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px 80px 60px 90px 160px', minWidth: 860, padding: '9px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            {['Email / Nome', 'Plano', 'XP', 'Nível', 'Cadastro', 'Alterar plano'].map(h => (
              <span key={h} style={{ fontSize: 12, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: 1 }}>{h}</span>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div style={{ padding: '32px 16px', textAlign: 'center', color: '#6B7280', fontSize: 13 }}>
              Nenhum usuário encontrado.
            </div>
          ) : filtered.map((u, i) => {
            const tier = resolveEffectivePlan(u)
            const cfg  = PLAN_CFG[tier]
            return (
              <div key={u.id} style={{ display: 'grid', gridTemplateColumns: '1fr 120px 80px 60px 90px 160px', minWidth: 860, padding: '12px 16px', alignItems: 'center', borderBottom: i < filtered.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                <div>
                  <div style={{ fontSize: 12, fontFamily: '"DM Mono", monospace', color: '#9CA3AF' }}>{u.email}</div>
                  {u.display_name && <div style={{ fontSize: 12, color: '#D1D5DB', marginTop: 2 }}>{u.display_name}</div>}
                </div>
                <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600, background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`, width: 'fit-content' }}>
                  {cfg.label}
                </span>
                <span style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#F8F8FF' }}>{(u.xp_total ?? 0).toLocaleString('pt-BR')}</span>
                <span style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#F8F8FF' }}>{u.level ?? 1}</span>
                <span style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#6B7280' }}>{fmtDate(u.created_at)}</span>
                <div style={{ display: 'flex', gap: 4 }}>
                  {(['started', 'pro', 'plus'] as PlanTier[]).filter(p => p !== tier).map(p => {
                    const isDowngrade = PLAN_ORDER.indexOf(p) < PLAN_ORDER.indexOf(tier)
                    const pc = PLAN_CFG[p]
                    const btnColor  = isDowngrade ? '#EF4444' : pc.color
                    const btnBg     = isDowngrade ? 'rgba(239,68,68,0.1)' : pc.bg
                    const btnBorder = isDowngrade ? 'rgba(239,68,68,0.35)' : pc.border
                    const arrow     = isDowngrade ? '↓' : '↑'
                    return (
                      <button
                        key={p}
                        onClick={() => {
                          if (isDowngrade && !window.confirm(`Rebaixar ${u.email} para ${pc.label}?`)) return
                          changePlan(u.id, p)
                        }}
                        disabled={changing === u.id}
                        style={{ padding: '3px 9px', borderRadius: 6, cursor: changing === u.id ? 'not-allowed' : 'pointer', opacity: changing === u.id ? 0.5 : 1, fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 11, fontWeight: 600, background: btnBg, color: btnColor, border: `1px solid ${btnBorder}`, transition: 'all 0.15s' }}
                      >
                        {changing === u.id ? '...' : `${arrow} ${pc.label}`}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
