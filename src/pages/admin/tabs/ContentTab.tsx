// ============================================================
// CalcMaster — Admin: Content Tab
// ============================================================

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { CURRICULUM, PHASE_LABELS, SYSTEM_LABELS } from '@/constants/curriculum'
import type { SystemType } from '@/constants/curriculum'

type PlanTier = 'started' | 'pro' | 'plus'

function defaultPlan(globalIdx: number): PlanTier {
  if (globalIdx <= 5)  return 'started'
  if (globalIdx <= 16) return 'pro'
  return 'plus'
}

const PLAN_META: Record<PlanTier, { label: string; color: string; bg: string; border: string }> = {
  started: { label: 'Started', color: '#9CA3AF', bg: 'rgba(107,114,128,0.15)', border: 'rgba(107,114,128,0.4)' },
  pro:     { label: 'Pro',     color: '#A78BFA', bg: 'rgba(124,58,237,0.15)',  border: 'rgba(124,58,237,0.4)'  },
  plus:    { label: 'Plus',    color: '#F59E0B', bg: 'rgba(245,158,11,0.15)',  border: 'rgba(245,158,11,0.4)'  },
}
const SYS_META: Record<SystemType, { color: string; bg: string; border: string }> = {
  foundations:  { color: '#9CA3AF', bg: 'rgba(107,114,128,0.12)', border: 'rgba(107,114,128,0.3)' },
  trachtenberg: { color: '#7C3AED', bg: 'rgba(124,58,237,0.12)',  border: 'rgba(124,58,237,0.3)'  },
  vedic:        { color: '#10B981', bg: 'rgba(16,185,129,0.12)',  border: 'rgba(16,185,129,0.3)'  },
  mixed:        { color: '#F59E0B', bg: 'rgba(245,158,11,0.12)',  border: 'rgba(245,158,11,0.3)'  },
}

interface DbModule {
  id: string; technique: string; phase: number; order_index: number
  is_published: boolean; xp_reward: number; min_plan: PlanTier
}
interface EnrichedModule {
  globalIdx: number; phase: 1|2|3|4; orderIndex: number; title: string
  description: string; system: SystemType; technique: string; stageCount: number
  xpReward: number; dbId: string | null; isPublished: boolean; minPlan: PlanTier
}

function buildEnriched(db: DbModule[]): EnrichedModule[] {
  const map = new Map<string, DbModule>()
  db.forEach(m => map.set(`${m.phase}-${m.order_index}`, m))
  return CURRICULUM.map((c, i) => {
    const globalIdx = i + 1
    const d = map.get(`${c.phase}-${c.orderIndex}`) ?? null
    return {
      globalIdx, phase: c.phase, orderIndex: c.orderIndex,
      title: c.title, description: c.description,
      system: c.system, technique: c.technique, stageCount: c.stageCount,
      xpReward: d?.xp_reward ?? c.xpReward,
      dbId: d?.id ?? null,
      isPublished: d?.is_published ?? false,
      minPlan: d?.min_plan ?? defaultPlan(globalIdx),
    }
  })
}

const PLAN_DIVIDERS: Record<number, PlanTier> = { 6: 'pro', 17: 'plus' }

export default function ContentTab() {
  const { isAdmin } = useAuth()
  const [dbModules, setDbModules]   = useState<DbModule[]>([])
  const [loading, setLoading]       = useState(true)
  const [busyPub, setBusyPub]       = useState<string | null>(null)
  const [busyPlan, setBusyPlan]     = useState<string | null>(null)
  const [expanded, setExpanded]     = useState<number | null>(null)
  const [dbError, setDbError]       = useState<string | null>(null)

  async function fetchModules() {
    setLoading(true)
    setDbError(null)

    // Tenta com min_plan; se falhar (coluna não existe), tenta sem
    let { data, error } = await (supabase as any)
      .from('modules')
      .select('id, technique, phase, order_index, is_published, xp_reward, min_plan')

    if (error) {
      const res = await (supabase as any)
        .from('modules')
        .select('id, technique, phase, order_index, is_published, xp_reward')
      if (res.error) {
        setDbError(`Erro ao carregar módulos: ${res.error.message}`)
        setDbModules([])
      } else {
        // min_plan não existe ainda — usa fallback por posição
        setDbModules(((res.data ?? []) as any[]).map((m, _, arr) => {
          const idx = arr.findIndex((x: any) => x.phase === m.phase && x.order_index === m.order_index)
          return { ...m, min_plan: defaultPlan(idx + 1) }
        }))
      }
    } else {
      setDbModules((data as DbModule[]) ?? [])
    }
    setLoading(false)
  }

  useEffect(() => { fetchModules() }, [])

  async function togglePublish(mod: EnrichedModule) {
    if (!mod.dbId || !isAdmin) return
    setBusyPub(mod.dbId)
    await (supabase as any).from('modules').update({ is_published: !mod.isPublished }).eq('id', mod.dbId)
    await fetchModules()
    setBusyPub(null)
  }

  async function changeMinPlan(mod: EnrichedModule, plan: PlanTier) {
    if (!mod.dbId || !isAdmin) return
    setBusyPlan(mod.dbId)
    await (supabase as any).from('modules').update({ min_plan: plan }).eq('id', mod.dbId)
    await fetchModules()
    setBusyPlan(null)
  }

  const enriched = buildEnriched(dbModules)
  const seeded   = enriched.filter(m => m.dbId !== null).length
  const published = enriched.filter(m => m.isPublished).length
  const phases   = [1, 2, 3, 4] as const

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif' }}>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 22, color: '#F8F8FF', margin: '0 0 4px', fontWeight: 700 }}>
          Índice do Currículo
        </h2>
        <p style={{ fontSize: 13, color: '#9CA3AF', margin: '0 0 4px' }}>
          {CURRICULUM.length} módulos no currículo · {seeded} no banco · {published} publicados
        </p>
        {isAdmin && (
          <p style={{ fontSize: 12, color: '#7C3AED', margin: 0 }}>
            ◈ Admin — clique em [Started] [Pro] [Plus] para mover módulos entre planos · clique em Status para publicar/despublicar
          </p>
        )}
        {dbError && (
          <div style={{ marginTop: 8, padding: '8px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, fontSize: 12, color: '#EF4444' }}>
            {dbError}
          </div>
        )}
        {seeded === 0 && !loading && !dbError && (
          <div style={{ marginTop: 8, padding: '8px 14px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8, fontSize: 12, color: '#F59E0B' }}>
            ⚠ Nenhum módulo encontrado no banco. Execute o seed SQL fornecido abaixo.
          </div>
        )}
      </div>

      {/* Legenda */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        {(Object.entries(PLAN_META) as [PlanTier, typeof PLAN_META.plus][]).map(([tier, meta]) => (
          <div key={tier} style={{ display: 'flex', alignItems: 'center', gap: 8, background: meta.bg, border: `1px solid ${meta.border}`, borderRadius: 8, padding: '5px 13px' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: meta.color, fontFamily: '"DM Mono", monospace' }}>{meta.label}</span>
            <span style={{ fontSize: 12, color: '#9CA3AF' }}>{enriched.filter(m => m.minPlan === tier).length} módulos</span>
          </div>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}>
          <div style={{ width: 36, height: 36, border: '3px solid rgba(124,58,237,0.3)', borderTopColor: '#7C3AED', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      ) : phases.map(phase => {
        const phaseMods = enriched.filter(m => m.phase === phase)
        if (!phaseMods.length) return null
        return (
          <div key={phase} style={{ marginBottom: 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <span style={{ fontFamily: '"DM Mono", monospace', fontSize: 11, fontWeight: 700, color: '#7C3AED', background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.25)', padding: '2px 9px', borderRadius: 4, textTransform: 'uppercase', letterSpacing: 1 }}>
                Fase {phase}
              </span>
              <span style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 15, fontWeight: 700, color: '#F8F8FF' }}>{PHASE_LABELS[phase]}</span>
            </div>

            <div className="table-scroll" style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, overflow: 'hidden' }}>
              {/* Header */}
              <div style={{ display: 'grid', gridTemplateColumns: '50px 1fr 100px 190px 50px 70px 120px', minWidth: 920, padding: '9px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['#','Módulo','Sistema','Plano mínimo','XP','Etapas','Status'].map(h => (
                  <span key={h} style={{ fontSize: 11, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: 1 }}>{h}</span>
                ))}
              </div>

              {phaseMods.map((mod, ri) => {
                const isLast    = ri === phaseMods.length - 1
                const divTier   = PLAN_DIVIDERS[mod.globalIdx]
                const isExp     = expanded === mod.globalIdx
                const plan      = PLAN_META[mod.minPlan]
                const sys       = SYS_META[mod.system]
                const bPub      = busyPub === mod.dbId
                const bPlan     = busyPlan === mod.dbId
                const hasDb     = !!mod.dbId

                return (
                  <div key={mod.globalIdx}>
                    {/* Divisor de plano */}
                    {divTier && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 16px', background: PLAN_META[divTier].bg, borderTop: `1px solid ${PLAN_META[divTier].border}`, borderBottom: `1px solid ${PLAN_META[divTier].border}` }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: PLAN_META[divTier].color, fontFamily: '"DM Mono", monospace', textTransform: 'uppercase', letterSpacing: 1 }}>
                          ▸ A partir daqui → Plano {PLAN_META[divTier].label}
                        </span>
                      </div>
                    )}

                    {/* Linha */}
                    <div
                      onClick={() => setExpanded(isExp ? null : mod.globalIdx)}
                      style={{ display: 'grid', gridTemplateColumns: '50px 1fr 100px 190px 50px 70px 120px', minWidth: 920, padding: '12px 16px', borderBottom: isLast && !isExp ? 'none' : '1px solid rgba(255,255,255,0.05)', cursor: 'pointer', alignItems: 'center', background: isExp ? 'rgba(124,58,237,0.05)' : 'transparent', transition: 'background 0.1s' }}
                      onMouseEnter={e => { if (!isExp) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.02)' }}
                      onMouseLeave={e => { if (!isExp) (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                    >
                      <span style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, fontWeight: 700, color: hasDb ? plan.color : '#4B5563' }}>
                        #{String(mod.globalIdx).padStart(2,'0')}
                      </span>

                      <span style={{ fontSize: 13, color: hasDb ? '#F8F8FF' : '#6B7280', fontWeight: 500, paddingRight: 10 }}>
                        {mod.title}
                        {!hasDb && <span style={{ fontSize: 11, color: '#EF4444', marginLeft: 8, fontFamily: '"DM Mono", monospace' }}>sem seed</span>}
                      </span>

                      <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 600, fontFamily: '"DM Mono", monospace', color: sys.color, background: sys.bg, border: `1px solid ${sys.border}`, padding: '2px 7px', borderRadius: 5, whiteSpace: 'nowrap' }}>
                        {SYSTEM_LABELS[mod.system]}
                      </span>

                      {/* Seletor de plano */}
                      {isAdmin ? (
                        <div onClick={e => e.stopPropagation()} style={{ display: 'flex', gap: 4 }}>
                          {(['started','pro','plus'] as PlanTier[]).map(tier => {
                            const pm = PLAN_META[tier]
                            const active = mod.minPlan === tier
                            return (
                              <button
                                key={tier}
                                disabled={bPlan || !hasDb}
                                onClick={() => !active && changeMinPlan(mod, tier)}
                                style={{
                                  padding: '2px 8px', borderRadius: 5, fontSize: 11, fontWeight: 700,
                                  fontFamily: '"DM Mono", monospace',
                                  cursor: (!hasDb || bPlan || active) ? 'default' : 'pointer',
                                  background: active ? pm.bg : 'transparent',
                                  color: active ? pm.color : '#4B5563',
                                  border: active ? `1px solid ${pm.border}` : '1px solid rgba(255,255,255,0.08)',
                                  opacity: bPlan ? 0.5 : 1, transition: 'all 0.15s',
                                }}
                              >
                                {bPlan && active ? '...' : pm.label}
                              </button>
                            )
                          })}
                        </div>
                      ) : (
                        <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, fontFamily: '"DM Mono", monospace', color: plan.color, background: plan.bg, border: `1px solid ${plan.border}`, padding: '2px 9px', borderRadius: 5 }}>
                          {plan.label}
                        </span>
                      )}

                      <span style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#9CA3AF' }}>{mod.xpReward}</span>
                      <span style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#6B7280' }}>{mod.stageCount}</span>

                      {/* Toggle publicar */}
                      <div onClick={e => e.stopPropagation()}>
                        <button
                          disabled={!hasDb || bPub || !isAdmin}
                          onClick={() => togglePublish(mod)}
                          title={!isAdmin ? 'Apenas admin' : !hasDb ? 'Sem seed no banco' : ''}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 6,
                            padding: '4px 10px', background: 'transparent',
                            border: `1px solid ${mod.isPublished ? 'rgba(16,185,129,0.35)' : 'rgba(107,114,128,0.3)'}`,
                            borderRadius: 7,
                            cursor: (!hasDb || bPub || !isAdmin) ? 'not-allowed' : 'pointer',
                            opacity: (!hasDb || bPub) ? 0.4 : 1, transition: 'all 0.15s',
                          }}
                        >
                          <span style={{ width: 7, height: 7, borderRadius: '50%', flexShrink: 0, background: mod.isPublished ? '#10B981' : '#6B7280', display: 'inline-block' }} />
                          <span style={{ fontSize: 11, fontWeight: 600, fontFamily: '"Outfit", system-ui, sans-serif', color: mod.isPublished ? '#10B981' : '#6B7280' }}>
                            {bPub ? '...' : mod.isPublished ? 'Publicado' : 'Rascunho'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Expandido */}
                    {isExp && (
                      <div style={{ padding: '10px 16px 14px 66px', borderBottom: isLast ? 'none' : '1px solid rgba(255,255,255,0.05)', background: 'rgba(124,58,237,0.03)' }}>
                        <p style={{ fontSize: 12, color: '#9CA3AF', margin: '0 0 5px', lineHeight: 1.6 }}>{mod.description}</p>
                        <span style={{ fontSize: 11, color: '#6B7280', fontFamily: '"DM Mono", monospace' }}>técnica: {mod.technique}</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
