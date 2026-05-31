import { useEffect, useMemo, useState } from 'react'
import { Award, BookOpen, CheckCircle2, Clock, Flame, X, Zap } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useIsMobile } from '@/hooks/useIsMobile'
import { getXPProgress } from '@/constants/xp-rules'

interface ModuleRow {
  id: string
  title: string
  phase: number
  order_index: number
  system: string
  is_published: boolean
}

interface ProgressRow {
  module_id: string | null
  status: string
  accuracy: number | null
  best_time: number | null
  sessions_count: number | null
  last_session_at: string | null
  completed_at: string | null
}

interface ProfileRow {
  xp_total: number | null
  level: number | null
  streak_current: number | null
  streak_max: number | null
}

interface AchievementUnlock {
  achievement_id: string
  unlocked_at: string
  achievements?: { title: string; xp_reward: number } | null
}

interface Props {
  userId: string
  userEmail: string
  userDisplayName: string | null
  onClose: () => void
}

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  locked:      { label: 'Bloqueado',  color: '#6B7280', bg: 'rgba(107,114,128,0.1)', border: 'rgba(107,114,128,0.2)' },
  available:   { label: 'Disponivel', color: '#9CA3AF', bg: 'rgba(156,163,175,0.1)', border: 'rgba(156,163,175,0.25)' },
  in_progress: { label: 'Em curso',   color: '#60A5FA', bg: 'rgba(59,130,246,0.12)', border: 'rgba(59,130,246,0.3)' },
  completed:   { label: 'Concluido',  color: '#10B981', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)' },
  mastered:    { label: 'Maestria',   color: '#F59E0B', bg: 'rgba(245,158,11,0.14)', border: 'rgba(245,158,11,0.35)' },
}

function fmtDate(iso: string | null) {
  if (!iso) return '—'
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

export default function UserProgressModal({ userId, userEmail, userDisplayName, onClose }: Props) {
  const isMobile = useIsMobile(768)
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [modules, setModules] = useState<ModuleRow[]>([])
  const [progress, setProgress] = useState<ProgressRow[]>([])
  const [achievements, setAchievements] = useState<AchievementUnlock[]>([])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      const [profileRes, modulesRes, progressRes, achRes] = await Promise.all([
        (supabase as any).from('profiles')
          .select('xp_total, level, streak_current, streak_max').eq('id', userId).single(),
        (supabase as any).from('modules')
          .select('id, title, phase, order_index, system, is_published')
          .eq('is_published', true)
          .order('phase', { ascending: true })
          .order('order_index', { ascending: true }),
        (supabase as any).from('user_progress')
          .select('module_id, status, accuracy, best_time, sessions_count, last_session_at, completed_at')
          .eq('user_id', userId),
        (supabase as any).from('user_achievements')
          .select('achievement_id, unlocked_at, achievements ( title, xp_reward )')
          .eq('user_id', userId)
          .order('unlocked_at', { ascending: false })
          .limit(20),
      ])
      if (cancelled) return
      setProfile(profileRes.data ?? null)
      setModules((modulesRes.data ?? []) as ModuleRow[])
      setProgress((progressRes.data ?? []) as ProgressRow[])
      setAchievements((achRes.data ?? []) as AchievementUnlock[])
      setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [userId])

  const progressByModule = useMemo(() => {
    const map = new Map<string, ProgressRow>()
    for (const row of progress) {
      if (row.module_id) map.set(row.module_id, row)
    }
    return map
  }, [progress])

  const phases = useMemo(() => {
    const groups = new Map<number, ModuleRow[]>()
    for (const mod of modules) {
      const list = groups.get(mod.phase) ?? []
      list.push(mod)
      groups.set(mod.phase, list)
    }
    return [...groups.entries()].sort(([a], [b]) => a - b)
  }, [modules])

  const totals = useMemo(() => {
    const total = modules.length
    let completed = 0
    let mastered = 0
    let inProgress = 0
    for (const mod of modules) {
      const row = progressByModule.get(mod.id)
      if (!row) continue
      if (row.status === 'completed') completed += 1
      else if (row.status === 'mastered') { completed += 1; mastered += 1 }
      else if (row.status === 'in_progress') inProgress += 1
    }
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0
    return { total, completed, mastered, inProgress, pct }
  }, [modules, progressByModule])

  const xpInfo = profile ? getXPProgress(profile.xp_total ?? 0) : null

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(2,2,8,0.72)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        zIndex: 80,
        display: 'flex',
        alignItems: isMobile ? 'flex-start' : 'center',
        justifyContent: 'center',
        padding: isMobile ? 0 : 24,
        overflowY: 'auto',
      }}
    >
      <div
        onClick={event => event.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 920,
          maxHeight: isMobile
            ? 'calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom))'
            : '90dvh',
          background: '#0F0F17',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: isMobile ? 0 : 22,
          color: '#F8F8FF',
          fontFamily: '"Outfit", system-ui, sans-serif',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: isMobile ? '14px 14px 12px' : '18px 22px',
            borderBottom: '1px solid rgba(255,255,255,0.07)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: 'rgba(16,185,129,0.14)',
              border: '1px solid rgba(16,185,129,0.3)',
              display: 'grid',
              placeItems: 'center',
              color: '#34D399',
              flexShrink: 0,
            }}
          >
            <BookOpen size={18} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 16, fontWeight: 700 }}>
              Progresso de {userDisplayName ?? userEmail.split('@')[0]}
            </div>
            <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 11, color: '#9CA3AF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {userEmail}
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar"
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#9CA3AF',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ overflowY: 'auto', padding: isMobile ? 14 : 22 }}>
          {loading ? (
            <div style={{ padding: 60, display: 'grid', placeItems: 'center' }}>
              <div style={{ width: 32, height: 32, border: '3px solid rgba(124,58,237,0.3)', borderTopColor: '#7C3AED', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
            </div>
          ) : (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: isMobile ? 'repeat(2, minmax(0,1fr))' : 'repeat(4, minmax(0,1fr))',
                  gap: 10,
                  marginBottom: 18,
                }}
              >
                {[
                  { icon: Zap,          label: 'XP total', value: (profile?.xp_total ?? 0).toLocaleString('pt-BR'), color: '#A78BFA' },
                  { icon: Award,        label: 'Nivel',    value: `${profile?.level ?? 1} · ${xpInfo?.current.title ?? '—'}`, color: '#F59E0B' },
                  { icon: Flame,        label: 'Streak',   value: `${profile?.streak_current ?? 0} (max ${profile?.streak_max ?? 0})`, color: '#F97316' },
                  { icon: CheckCircle2, label: 'Modulos',  value: `${totals.completed}/${totals.total} (${totals.pct}%)`, color: '#10B981' },
                ].map(item => {
                  const Icon = item.icon
                  return (
                    <div
                      key={item.label}
                      style={{
                        background: 'rgba(255,255,255,0.025)',
                        border: '1px solid rgba(255,255,255,0.06)',
                        borderRadius: 14,
                        padding: '12px 14px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                        <div style={{ fontSize: 11, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: 0.6 }}>{item.label}</div>
                        <Icon size={14} color={item.color} />
                      </div>
                      <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 14, color: '#F8F8FF' }}>{item.value}</div>
                    </div>
                  )
                })}
              </div>

              {xpInfo && xpInfo.next && (
                <div style={{ marginBottom: 22 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12, color: '#9CA3AF' }}>
                    <span>{xpInfo.current.title} → {xpInfo.next.title}</span>
                    <span>{xpInfo.xpInCurrentLevel} / {xpInfo.xpInCurrentLevel + xpInfo.xpNeededForNext} XP</span>
                  </div>
                  <div style={{ height: 8, background: 'rgba(255,255,255,0.05)', borderRadius: 999, overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${xpInfo.progressPercent}%`,
                        background: 'linear-gradient(90deg, #7C3AED, #A78BFA)',
                      }}
                    />
                  </div>
                </div>
              )}

              {phases.map(([phase, list]) => {
                const phaseCompleted = list.filter(mod => {
                  const row = progressByModule.get(mod.id)
                  return row && (row.status === 'completed' || row.status === 'mastered')
                }).length

                return (
                  <div key={phase} style={{ marginBottom: 18 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                      <div style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 14, fontWeight: 700, color: '#F8F8FF' }}>
                        Fase {phase}
                      </div>
                      <div style={{ fontSize: 12, color: '#9CA3AF', fontFamily: '"DM Mono", monospace' }}>
                        {phaseCompleted}/{list.length}
                      </div>
                    </div>
                    <div style={{ display: 'grid', gap: 8 }}>
                      {list.map(mod => {
                        const row = progressByModule.get(mod.id)
                        const status = row?.status ?? 'available'
                        const meta = STATUS_CFG[status] ?? STATUS_CFG.available
                        return (
                          <div
                            key={mod.id}
                            style={{
                              display: 'grid',
                              gridTemplateColumns: isMobile ? '1fr auto' : 'minmax(0,1fr) 110px 110px 130px',
                              gap: isMobile ? 8 : 12,
                              alignItems: 'center',
                              background: 'rgba(255,255,255,0.02)',
                              border: '1px solid rgba(255,255,255,0.05)',
                              borderRadius: 12,
                              padding: '10px 12px',
                            }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 600, color: '#F8F8FF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {mod.title}
                              </div>
                              <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>
                                {mod.system} · ordem {mod.order_index}
                              </div>
                            </div>
                            <span style={{ display: 'inline-flex', justifySelf: isMobile ? 'end' : 'start', padding: '3px 9px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: meta.bg, color: meta.color, border: `1px solid ${meta.border}` }}>
                              {meta.label}
                            </span>
                            {!isMobile && (
                              <>
                                <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#9CA3AF' }}>
                                  {row?.accuracy != null ? `${Math.round(row.accuracy)}% prec.` : '—'}
                                </div>
                                <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 11, color: '#6B7280', display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <Clock size={11} />
                                  {fmtDate(row?.last_session_at ?? null)}
                                </div>
                              </>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}

              {achievements.length > 0 && (
                <div style={{ marginTop: 22 }}>
                  <div style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 14, fontWeight: 700, marginBottom: 10 }}>
                    Conquistas recentes ({achievements.length})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {achievements.map(a => (
                      <div
                        key={a.achievement_id}
                        style={{
                          padding: '8px 12px',
                          background: 'rgba(245,158,11,0.08)',
                          border: '1px solid rgba(245,158,11,0.25)',
                          borderRadius: 999,
                          fontSize: 12,
                          color: '#FCD34D',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <Award size={12} />
                        {a.achievements?.title ?? a.achievement_id}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
