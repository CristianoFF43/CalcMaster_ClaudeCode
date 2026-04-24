// ============================================================
// CalcMaster — Admin: Metrics Tab (ETAPA 8)
// ============================================================

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { resolveEffectivePlan } from '@/lib/subscription-access'

interface ProfileRow {
  plan: string
  subscription_status: string | null
  subscription_started_at: string | null
  subscription_expires_at: string | null
  xp_total: number
  level: number
  created_at: string
}

interface XpRow {
  reason: string
  amount: number
  created_at: string
}

interface ProgressRow {
  status: string
}

interface MetricsState {
  totalUsers: number
  premiumUsers: number
  totalXp: number
  completedLessons: number
  dau: number
  retention7: number
  retention30: number
  conversionRate: number
  xpByReason: Record<string, number>
  recentXp: XpRow[]
}

export default function MetricsTab() {
  const [metrics, setMetrics] = useState<MetricsState | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const [profilesRes, xpRes, progressRes] = await Promise.all([
        (supabase as any).from('profiles').select('plan, subscription_status, subscription_started_at, subscription_expires_at, xp_total, level, created_at, last_activity_date'),
        (supabase as any).from('xp_transactions').select('reason, amount, created_at').order('created_at', { ascending: false }).limit(200),
        (supabase as any).from('user_progress').select('status').eq('status', 'completed'),
      ])

      const profiles = (profilesRes.data as (ProfileRow & { last_activity_date: string | null })[]) ?? []
      const xpRows   = (xpRes.data   as XpRow[])          ?? []
      const progress = (progressRes.data as ProgressRow[]) ?? []

      const today     = new Date().toISOString().slice(0, 10)
      const d7ago     = new Date(Date.now() - 7  * 86400000).toISOString().slice(0, 10)
      const d30ago    = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)

      const totalXp      = profiles.reduce((s, p) => s + (p.xp_total ?? 0), 0)
      const premiumCount = profiles.filter(p => resolveEffectivePlan(p) !== 'started').length
      const dau          = profiles.filter(p => p.last_activity_date === today).length

      const eligible7  = profiles.filter(p => p.created_at <= d7ago)
      const retention7 = eligible7.length > 0
        ? Math.round(eligible7.filter(p => p.last_activity_date != null && p.last_activity_date >= d7ago).length / eligible7.length * 100)
        : 0

      const eligible30  = profiles.filter(p => p.created_at <= d30ago)
      const retention30 = eligible30.length > 0
        ? Math.round(eligible30.filter(p => p.last_activity_date != null && p.last_activity_date >= d30ago).length / eligible30.length * 100)
        : 0

      const conversionRate = profiles.length > 0
        ? Math.round(premiumCount / profiles.length * 100)
        : 0

      const xpByReason: Record<string, number> = {}
      for (const x of xpRows) {
        xpByReason[x.reason] = (xpByReason[x.reason] ?? 0) + (x.amount ?? 0)
      }

      setMetrics({
        totalUsers:       profiles.length,
        premiumUsers:     premiumCount,
        totalXp,
        completedLessons: progress.length,
        dau,
        retention7,
        retention30,
        conversionRate,
        xpByReason,
        recentXp:         xpRows.slice(0, 20),
      })
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}>
        <div style={{
          width: 36, height: 36,
          border: '3px solid rgba(124,58,237,0.3)',
          borderTopColor: '#7C3AED',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    )
  }

  if (!metrics) return null

  const maxXp = Math.max(...Object.values(metrics.xpByReason), 1)

  const KPI_CARDS = [
    { label: 'Total Usuários',       value: metrics.totalUsers,                 color: '#7C3AED', suffix: '' },
    { label: 'Usuários Premium',     value: metrics.premiumUsers,               color: '#F59E0B', suffix: '' },
    { label: 'Total XP Distribuído', value: metrics.totalXp,                    color: '#10B981', suffix: '' },
    { label: 'Lições Completas',     value: metrics.completedLessons,           color: '#9CA3AF', suffix: '' },
    { label: 'DAU (hoje)',           value: metrics.dau,                        color: '#7C3AED', suffix: '' },
    { label: 'Retenção 7 dias',      value: metrics.retention7,                 color: '#10B981', suffix: '%' },
    { label: 'Retenção 30 dias',     value: metrics.retention30,                color: '#F59E0B', suffix: '%' },
    { label: 'Conversão Free→Prem', value: metrics.conversionRate,             color: '#EF4444', suffix: '%' },
  ]

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 22, color: '#F8F8FF', margin: '0 0 4px', fontWeight: 700 }}>
          Métricas
        </h2>
        <p style={{ fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 13, color: '#9CA3AF', margin: 0 }}>
          Visão geral da plataforma
        </p>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
        {KPI_CARDS.map(card => (
          <div key={card.label} style={{
            background: '#12121A',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 16,
            padding: '20px 24px',
          }}>
            <p style={{ fontFamily: '"DM Mono", monospace', fontSize: 32, fontWeight: 700, color: card.color, margin: '0 0 6px' }}>
              {card.value.toLocaleString('pt-BR')}{card.suffix}
            </p>
            <p style={{ fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 12, color: '#9CA3AF', margin: 0, textTransform: 'uppercase', letterSpacing: 1 }}>
              {card.label}
            </p>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* XP por motivo */}
        <div style={{
          background: '#12121A',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 16,
          padding: 24,
        }}>
          <h3 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 15, color: '#F8F8FF', margin: '0 0 20px', fontWeight: 700 }}>
            XP por Motivo
          </h3>
          {Object.entries(metrics.xpByReason).map(([reason, total]) => (
            <div key={reason} style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#9CA3AF' }}>{reason}</span>
                <span style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#F8F8FF' }}>{total.toLocaleString('pt-BR')}</span>
              </div>
              <div style={{ height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 3 }}>
                <div style={{
                  height: '100%',
                  width: `${(total / maxXp) * 100}%`,
                  background: '#7C3AED',
                  borderRadius: 3,
                  transition: 'width 0.4s ease',
                }} />
              </div>
            </div>
          ))}
          {Object.keys(metrics.xpByReason).length === 0 && (
            <p style={{ color: '#6B7280', fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 13 }}>
              Nenhuma transação ainda.
            </p>
          )}
        </div>

        {/* Últimas transações XP */}
        <div style={{
          background: '#12121A',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 16,
          padding: 24,
          overflowY: 'auto',
          maxHeight: 400,
        }}>
          <h3 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 15, color: '#F8F8FF', margin: '0 0 16px', fontWeight: 700 }}>
            Últimas 20 Transações XP
          </h3>
          {metrics.recentXp.length === 0 ? (
            <p style={{ color: '#6B7280', fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 13 }}>
              Nenhuma transação ainda.
            </p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {['Motivo', 'XP', 'Data'].map(h => (
                    <th key={h} style={{
                      padding: '6px 0',
                      textAlign: 'left',
                      fontFamily: '"Outfit", system-ui, sans-serif',
                      fontSize: 11,
                      color: '#6B7280',
                      textTransform: 'uppercase',
                      letterSpacing: 1,
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {metrics.recentXp.map((x, i) => (
                  <tr key={i} style={{ borderBottom: i < metrics.recentXp.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}>
                    <td style={{ padding: '8px 0', fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#9CA3AF' }}>
                      {x.reason}
                    </td>
                    <td style={{ padding: '8px 0', fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#10B981' }}>
                      +{x.amount}
                    </td>
                    <td style={{ padding: '8px 0', fontFamily: '"DM Mono", monospace', fontSize: 11, color: '#6B7280' }}>
                      {x.created_at ? new Date(x.created_at).toLocaleDateString('pt-BR') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
