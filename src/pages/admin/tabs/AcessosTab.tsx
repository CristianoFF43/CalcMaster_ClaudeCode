// ============================================================
// CalcMaster — Admin: Acessos Tab
// Visão unificada: todos os usuários + seus acessos/entitlements
// O admin pode conceder ou revogar acesso a qualquer usuário
// ============================================================

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { adminSetUserAccess } from '@/lib/admin-access'
import { hasPaidSubscriptionAccess, isActiveSubscription, resolveEffectivePlan } from '@/lib/subscription-access'
import { useIsMobile } from '@/hooks/useIsMobile'

type PlanTier = 'started' | 'pro' | 'plus'

interface ProfileRow {
  id: string
  email: string
  display_name: string | null
  plan: PlanTier
  subscription_status: string | null
  subscription_plan: string | null
  subscription_started_at: string | null
  subscription_expires_at: string | null
  cakto_last_offer_id: string | null
  created_at: string
}

interface EntitlementRow {
  id: string
  user_id: string | null
  email: string
  provider: string
  plan_id: string | null
  status: string
  starts_at: string | null
  ends_at: string | null
  created_at: string
}

// Visão unificada: perfil + entitlement associado (se houver)
interface AccessRow {
  userId: string
  email: string
  displayName: string | null
  plan: PlanTier
  effectivePlan: PlanTier
  subscriptionStatus: string | null
  subscriptionPlan: string | null
  subscriptionStartedAt: string | null
  subscriptionExpiresAt: string | null
  caktoLastOfferId: string | null
  since: string
  entitlement: EntitlementRow | null
}

const PLAN_CFG: Record<PlanTier, { label: string; color: string; bg: string; border: string }> = {
  started: { label: 'Started', color: '#9CA3AF', bg: 'rgba(107,114,128,0.15)', border: 'rgba(107,114,128,0.35)' },
  pro:     { label: 'Pro',     color: '#A78BFA', bg: 'rgba(124,58,237,0.15)',  border: 'rgba(124,58,237,0.35)'  },
  plus:    { label: 'Plus',    color: '#F59E0B', bg: 'rgba(245,158,11,0.15)',  border: 'rgba(245,158,11,0.35)'  },
}

const PROVIDER_LABELS: Record<string, string> = {
  cakto: 'Cakto', hotmart: 'Hotmart', kiwify: 'Kiwify',
  ticto: 'Ticto', stripe: 'Stripe', manual: 'Manual',
}

function fmtDate(iso: string | null) {
  if (!iso) return '—'
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`
}

function hasActiveEntitlement(row: AccessRow): boolean {
  if (row.entitlement?.status !== 'active') return false
  if (!row.entitlement.ends_at) return true
  return new Date(row.entitlement.ends_at) > new Date()
}

function hasPaidAccess(row: AccessRow): boolean {
  return (
    (hasActiveEntitlement(row) && row.entitlement?.provider !== 'manual')
    || hasPaidSubscriptionAccess({
      subscription_status: row.subscriptionStatus,
      subscription_expires_at: row.subscriptionExpiresAt,
    })
  )
}

function hasManualAccess(row: AccessRow): boolean {
  return (
    (row.entitlement?.provider === 'manual' && row.entitlement.status === 'active')
    || (row.plan !== 'started' && !hasPaidAccess(row))
  )
}

function accessSource(row: AccessRow): string {
  if (row.entitlement) return PROVIDER_LABELS[row.entitlement.provider] ?? row.entitlement.provider
  if (isActiveSubscription({
    subscription_status: row.subscriptionStatus,
    subscription_expires_at: row.subscriptionExpiresAt,
  })) return 'Cakto'
  return row.plan !== 'started' ? 'Manual' : 'Gratuito'
}

export default function AcessosTab() {
  const isCompact = useIsMobile(1024)
  const [rows, setRows]         = useState<AccessRow[]>([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [filter, setFilter]     = useState<string>('all')
  const [busy, setBusy]         = useState<string | null>(null)

  // Modal de concessão manual
  const [grantTarget, setGrantTarget] = useState<AccessRow | null>(null)
  const [grantPlan, setGrantPlan]     = useState<PlanTier>('pro')

  async function fetchAll() {
    setLoading(true)
    const [profRes, entRes] = await Promise.all([
      (supabase as any).from('profiles').select('id, email, display_name, plan, subscription_status, subscription_plan, subscription_started_at, subscription_expires_at, cakto_last_offer_id, created_at').order('created_at', { ascending: false }).limit(300),
      (supabase as any).from('entitlements').select('id, user_id, email, provider, plan_id, status, starts_at, ends_at, created_at').limit(500),
    ])

    const profiles = (profRes.data as ProfileRow[]) ?? []
    const entitlements = (entRes.data as EntitlementRow[]) ?? []

    // Cria mapa email→entitlement e userId→entitlement
    const entByUserId = new Map<string, EntitlementRow>()
    const entByEmail  = new Map<string, EntitlementRow>()
    entitlements.forEach(e => {
      if (e.user_id) entByUserId.set(e.user_id, e)
      entByEmail.set(e.email.toLowerCase(), e)
    })

    const unified: AccessRow[] = profiles.map(p => ({
      userId:      p.id,
      email:       p.email,
      displayName: p.display_name,
      plan:        p.plan,
      effectivePlan: resolveEffectivePlan(p),
      subscriptionStatus: p.subscription_status,
      subscriptionPlan: p.subscription_plan,
      subscriptionStartedAt: p.subscription_started_at,
      subscriptionExpiresAt: p.subscription_expires_at,
      caktoLastOfferId: p.cakto_last_offer_id,
      since:       p.created_at,
      entitlement: entByUserId.get(p.id) ?? entByEmail.get(p.email.toLowerCase()) ?? null,
    }))

    setRows(unified)
    setLoading(false)
  }

  useEffect(() => { fetchAll() }, [])

  // Conceder acesso manualmente (cria entitlement "manual" e atualiza plano)
  async function grantAccess(row: AccessRow, plan: PlanTier) {
    setBusy(row.userId)
    try {
      await adminSetUserAccess(row.userId, plan)
      await fetchAll()
      setGrantTarget(null)
    } finally {
      setBusy(null)
    }
  }

  // Revogar acesso (volta para started)
  async function revokeAccess(row: AccessRow) {
    setBusy(row.userId)
    try {
      await adminSetUserAccess(row.userId, 'started')
      await fetchAll()
    } finally {
      setBusy(null)
    }
  }

  const filtered = rows.filter(r => {
    const ms = r.email.toLowerCase().includes(search.toLowerCase()) ||
      (r.displayName ?? '').toLowerCase().includes(search.toLowerCase())
    if (!ms) return false
    if (filter === 'all') return true
    if (filter === 'paid') return hasPaidAccess(r)
    if (filter === 'manual') return hasManualAccess(r)
    if (filter === 'started') return r.effectivePlan === 'started' && !hasActiveEntitlement(r)
    return r.effectivePlan === filter
  })

  const counts = {
    all:     rows.length,
    paid:    rows.filter(hasPaidAccess).length,
    manual:  rows.filter(hasManualAccess).length,
    started: rows.filter(r => r.effectivePlan === 'started' && !hasActiveEntitlement(r)).length,
  }

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif' }}>

      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 22, color: '#F8F8FF', margin: '0 0 4px', fontWeight: 700 }}>Acessos</h2>
        <p style={{ fontSize: 13, color: '#9CA3AF', margin: 0 }}>
          Todos os usuários e seus acessos. Conceda ou revogue planos diretamente.
        </p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: isCompact ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'Total', value: counts.all, color: '#F8F8FF' },
          { label: 'Pagantes', value: counts.paid, color: '#10B981' },
          { label: 'Acesso manual', value: counts.manual, color: '#A78BFA' },
          { label: 'Sem plano', value: counts.started, color: '#9CA3AF' },
        ].map(c => (
          <div key={c.label} style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: '14px 18px' }}>
            <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 22, fontWeight: 500, color: c.color, lineHeight: 1 }}>{c.value}</div>
            <div style={{ fontSize: 12, color: '#9CA3AF', marginTop: 3 }}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {[
            { key: 'all',     label: `Todos (${counts.all})` },
            { key: 'paid',    label: `Pagantes (${counts.paid})` },
            { key: 'manual',  label: `Manual (${counts.manual})` },
            { key: 'started', label: `Sem plano (${counts.started})` },
          ].map(f => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              style={{ padding: '5px 13px', borderRadius: 8, fontSize: 12, cursor: 'pointer', fontFamily: '"Outfit", system-ui, sans-serif', fontWeight: 600, background: filter === f.key ? 'rgba(124,58,237,0.2)' : 'transparent', border: filter === f.key ? '1px solid rgba(124,58,237,0.5)' : '1px solid rgba(255,255,255,0.1)', color: filter === f.key ? '#A78BFA' : '#9CA3AF' }}>
              {f.label}
            </button>
          ))}
        </div>
        <input type="text" placeholder="Buscar por e-mail ou nome..." value={search} onChange={e => setSearch(e.target.value)}
          style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#F8F8FF', fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 14, padding: '8px 13px', width: isCompact ? '100%' : 240, outline: 'none' }} />
      </div>

      {/* Modal de concessão */}
      {grantTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#12121A', border: '1px solid rgba(124,58,237,0.4)', borderRadius: 16, padding: 28, width: 380, maxWidth: '90vw' }}>
            <h3 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 16, fontWeight: 700, color: '#F8F8FF', margin: '0 0 6px' }}>Conceder acesso</h3>
            <p style={{ fontSize: 12, color: '#9CA3AF', margin: '0 0 18px' }}>{grantTarget.email}</p>
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              {(['pro', 'plus'] as PlanTier[]).map(p => {
                const pc = PLAN_CFG[p]
                return (
                  <button key={p} onClick={() => setGrantPlan(p)}
                    style={{ flex: 1, padding: '10px', borderRadius: 8, cursor: 'pointer', fontFamily: '"Outfit", system-ui, sans-serif', fontWeight: 700, fontSize: 14, background: grantPlan === p ? pc.bg : 'transparent', color: grantPlan === p ? pc.color : '#6B7280', border: grantPlan === p ? `1px solid ${pc.border}` : '1px solid rgba(255,255,255,0.1)', transition: 'all 0.15s' }}>
                    {pc.label}
                  </button>
                )
              })}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => grantAccess(grantTarget, grantPlan)} disabled={busy === grantTarget.userId}
                style={{ flex: 1, padding: '10px', background: 'linear-gradient(135deg,#7C3AED,#6D28D9)', border: 'none', borderRadius: 8, color: '#fff', fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 13, fontWeight: 600, cursor: busy === grantTarget.userId ? 'not-allowed' : 'pointer', opacity: busy === grantTarget.userId ? 0.6 : 1 }}>
                {busy === grantTarget.userId ? 'Concedendo...' : `Conceder ${PLAN_CFG[grantPlan].label}`}
              </button>
              <button onClick={() => setGrantTarget(null)}
                style={{ padding: '10px 16px', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#9CA3AF', fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 13, cursor: 'pointer' }}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}>
          <div style={{ width: 36, height: 36, border: '3px solid rgba(124,58,237,0.3)', borderTopColor: '#7C3AED', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      ) : isCompact ? (
        <div style={{ display: 'grid', gap: 12 }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#6B7280', fontSize: 13 }}>Nenhum resultado.</div>
          ) : filtered.map(r => {
            const pc  = PLAN_CFG[r.effectivePlan] ?? PLAN_CFG.started
            const ent = r.entitlement
            const isBusy = busy === r.userId
            const hasAccess = r.effectivePlan !== 'started' || hasActiveEntitlement(r)
            const isActive = ent ? ent.status === 'active' : r.effectivePlan !== 'started'
            const statusLabel = ent ? (ent.status === 'active' ? 'Ativo' : ent.status) : r.effectivePlan !== 'started' ? 'Ativo' : 'Gratuito'

            return (
              <div key={r.userId} style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#9CA3AF', wordBreak: 'break-word' }}>{r.email}</div>
                    {r.displayName && <div style={{ fontSize: 14, color: '#F8F8FF', fontWeight: 600, marginTop: 4 }}>{r.displayName}</div>}
                  </div>
                  <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: pc.bg, color: pc.color, border: `1px solid ${pc.border}`, whiteSpace: 'nowrap' }}>
                    {pc.label}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginBottom: 12 }}>
                  {[
                    { label: 'Fonte', value: accessSource(r) },
                    { label: 'Status', value: statusLabel, color: isActive ? '#10B981' : '#9CA3AF' },
                    { label: 'Cadastro', value: fmtDate(r.since) },
                    { label: 'Expira', value: fmtDate(r.subscriptionExpiresAt ?? ent?.ends_at ?? null) },
                  ].map(item => (
                    <div key={item.label} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 10, padding: '9px 10px' }}>
                      <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 4 }}>{item.label}</div>
                      <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: item.color ?? '#F8F8FF', wordBreak: 'break-word' }}>{item.value}</div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => setGrantTarget(r)}
                    disabled={isBusy}
                    style={{ padding: '7px 10px', background: 'rgba(124,58,237,0.15)', border: '1px solid rgba(124,58,237,0.35)', borderRadius: 9, color: '#A78BFA', fontSize: 12, fontWeight: 600, cursor: isBusy ? 'not-allowed' : 'pointer' }}>
                    Conceder acesso
                  </button>
                  {hasAccess && (
                    <button
                      onClick={() => revokeAccess(r)}
                      disabled={isBusy}
                      style={{ padding: '7px 10px', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 9, color: '#EF4444', fontSize: 12, fontWeight: 600, cursor: isBusy ? 'not-allowed' : 'pointer', opacity: isBusy ? 0.5 : 1 }}>
                      {isBusy ? '...' : 'Revogar'}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="table-scroll" style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, overflow: 'hidden' }}>
          {/* Header tabela */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px 110px 110px 90px 180px', minWidth: 860, padding: '9px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            {['Email / Nome', 'Plano', 'Fonte acesso', 'Status', 'Cadastro', 'Ações admin'].map(h => (
              <span key={h} style={{ fontSize: 12, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: 1 }}>{h}</span>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#6B7280', fontSize: 13 }}>Nenhum resultado.</div>
          ) : filtered.map((r, i) => {
            const pc  = PLAN_CFG[r.effectivePlan] ?? PLAN_CFG.started
            const ent = r.entitlement
            const isBusy = busy === r.userId
            const hasAccess = r.effectivePlan !== 'started' || hasActiveEntitlement(r)

            return (
              <div key={r.userId} style={{ display: 'grid', gridTemplateColumns: '1fr 100px 110px 110px 90px 180px', minWidth: 860, padding: '12px 16px', alignItems: 'center', borderBottom: i < filtered.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                {/* Email/nome */}
                <div>
                  <div style={{ fontSize: 12, fontFamily: '"DM Mono", monospace', color: '#9CA3AF' }}>{r.email}</div>
                  {r.displayName && <div style={{ fontSize: 12, color: '#D1D5DB', marginTop: 2 }}>{r.displayName}</div>}
                </div>

                {/* Plano */}
                <span style={{ display: 'inline-block', padding: '2px 9px', borderRadius: 6, fontSize: 12, fontWeight: 600, background: pc.bg, color: pc.color, border: `1px solid ${pc.border}`, width: 'fit-content' }}>
                  {pc.label}
                </span>

                {/* Fonte */}
                <span style={{ fontSize: 12, color: '#D1D5DB', fontFamily: '"DM Mono", monospace' }}>
                  {accessSource(r)}
                </span>

                {/* Status */}
                {(() => {
                  const isActive = ent ? ent.status === 'active' : r.effectivePlan !== 'started'
                  const label    = ent ? (ent.status === 'active' ? 'Ativo' : ent.status) : r.effectivePlan !== 'started' ? 'Ativo' : 'Gratuito'
                  return (
                    <span style={{
                      display: 'inline-block', padding: '2px 9px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                      width: 'fit-content',
                      background: isActive ? 'rgba(16,185,129,0.15)' : 'rgba(107,114,128,0.15)',
                      color:      isActive ? '#10B981' : '#9CA3AF',
                      border:    `1px solid ${isActive ? 'rgba(16,185,129,0.35)' : 'rgba(107,114,128,0.35)'}`,
                    }}>
                      {label}
                    </span>
                  )
                })()}

                {/* Data */}
                <span style={{ fontSize: 12, fontFamily: '"DM Mono", monospace', color: '#6B7280' }}>{fmtDate(r.since)}</span>

                {/* Ações */}
                <div style={{ display: 'flex', gap: 5 }}>
                  <button
                    onClick={() => setGrantTarget(r)}
                    disabled={isBusy}
                    style={{ padding: '4px 10px', background: 'rgba(124,58,237,0.15)', border: '1px solid rgba(124,58,237,0.35)', borderRadius: 7, color: '#A78BFA', fontSize: 11, fontWeight: 600, cursor: isBusy ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap' }}>
                    Conceder acesso
                  </button>
                  {hasAccess && (
                    <button
                      onClick={() => revokeAccess(r)}
                      disabled={isBusy}
                      style={{ padding: '4px 10px', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 7, color: '#EF4444', fontSize: 11, fontWeight: 600, cursor: isBusy ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap', opacity: isBusy ? 0.5 : 1 }}>
                      {isBusy ? '...' : 'Revogar'}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
