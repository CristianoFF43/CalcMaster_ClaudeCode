// ============================================================
// CalcMaster — Ranking semanal (top 50)
// Pódio + lista + countdown + banner do vencedor anterior
// Responsivo: desktop / tablet / mobile.
// ============================================================
import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import AppShell from '@/components/layout/AppShell'
import { useAuth } from '@/hooks/useAuth'
import { useIsMobile } from '@/hooks/useIsMobile'
import { useLeaderboard, getNextResetUTC, formatCountdown, type LeaderboardEntry } from '@/hooks/useLeaderboard'

function nameOf(e: { display_name: string | null; email: string | null }, fallback = 'Anônimo'): string {
  if (e.display_name && e.display_name.trim()) return e.display_name.trim()
  if (e.email) return e.email.split('@')[0]
  return fallback
}

function initials(name: string): string {
  const parts = name.split(' ').filter(Boolean)
  const a = parts[0]?.[0] ?? '?'
  const b = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (a + b).toUpperCase()
}

export default function RankingPage() {
  const { user } = useAuth()
  const isMobile = useIsMobile()
  const isTablet = useIsMobile(1024) && !isMobile
  const { loading, top, me, lastWinner } = useLeaderboard(user?.id)

  // Countdown ao vivo
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  const reset = useMemo(() => getNextResetUTC(), [])
  const countdown = formatCountdown(new Date(reset.getTime() - (Date.now() - now)))

  const podium  = top.slice(0, 3)
  const rest    = top.slice(3)
  const myRow   = top.find(t => t.user_id === user?.id) ?? null
  const showMeStrip = !myRow && me.rank != null

  return (
    <AppShell>
      <div style={{
        maxWidth: 960,
        margin: '0 auto',
        padding: isMobile ? '20px 14px 24px' : isTablet ? '28px 20px' : '36px 32px',
      }}>
        {/* ── Header ── */}
        <div style={{ marginBottom: isMobile ? 16 : 24 }}>
          <h1 style={{
            fontFamily: '"Syne", system-ui, sans-serif',
            fontSize: isMobile ? 26 : 34,
            fontWeight: 700,
            color: '#F8F8FF',
            margin: 0,
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <span>🏆</span> Ranking semanal
          </h1>
          <p style={{ color: '#9CA3AF', fontSize: isMobile ? 13 : 14, margin: '6px 0 0' }}>
            Top 50 da semana. Reset toda segunda 00:00 UTC.
            <span style={{ color: '#A855F7', marginLeft: 8, fontFamily: '"DM Mono", monospace' }}>
              ⏱ {countdown}
            </span>
          </p>
        </div>

        {/* ── Banner vencedor da semana anterior ── */}
        {lastWinner && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              background: 'linear-gradient(135deg, rgba(245,158,11,0.18), rgba(124,58,237,0.18))',
              border: '1px solid rgba(245,158,11,0.35)',
              borderRadius: 14,
              padding: isMobile ? '12px 14px' : '14px 18px',
              marginBottom: isMobile ? 16 : 20,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: 26 }}>👑</span>
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontSize: 12, color: '#F59E0B', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                Campeão da semana anterior
              </div>
              <div style={{ fontSize: isMobile ? 15 : 16, color: '#F8F8FF', fontWeight: 600, marginTop: 2 }}>
                {nameOf({ display_name: lastWinner.display_name, email: null })}
                <span style={{ color: '#9CA3AF', fontWeight: 400, marginLeft: 8, fontFamily: '"DM Mono", monospace', fontSize: 13 }}>
                  {lastWinner.xp_week.toLocaleString('pt-BR')} XP
                </span>
              </div>
            </div>
            <div style={{
              background: 'rgba(245,158,11,0.22)',
              color: '#F59E0B',
              padding: '6px 12px',
              borderRadius: 8,
              fontFamily: '"DM Mono", monospace',
              fontSize: 13,
              fontWeight: 600,
            }}>
              +{lastWinner.bonus_amount} XP
            </div>
          </motion.div>
        )}

        {loading && (
          <div style={{ color: '#6B7280', textAlign: 'center', padding: 40 }}>Carregando ranking…</div>
        )}

        {!loading && top.length === 0 && (
          <div style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px dashed rgba(255,255,255,0.1)',
            borderRadius: 14,
            padding: isMobile ? 24 : 40,
            textAlign: 'center',
            color: '#9CA3AF',
          }}>
            Ninguém pontuou esta semana ainda.<br />
            <span style={{ color: '#A855F7' }}>Seja o primeiro!</span>
          </div>
        )}

        {/* ── Pódio top 3 ── */}
        {!loading && podium.length > 0 && (
          <Podium podium={podium} isMobile={isMobile} currentUserId={user?.id} />
        )}

        {/* ── Lista 4–50 ── */}
        {!loading && rest.length > 0 && (
          <div style={{
            background: 'rgba(255,255,255,0.025)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 14,
            overflow: 'hidden',
            marginTop: isMobile ? 16 : 20,
          }}>
            {rest.map(entry => (
              <RankRow key={entry.user_id} entry={entry} isMe={entry.user_id === user?.id} isMobile={isMobile} />
            ))}
          </div>
        )}

        {/* ── Faixa do usuário (quando fora do top 50) ── */}
        {showMeStrip && (
          <div style={{
            position: 'sticky',
            bottom: isMobile ? 90 : 16,
            marginTop: 16,
            background: 'rgba(124,58,237,0.18)',
            border: '1px solid rgba(124,58,237,0.45)',
            borderRadius: 12,
            padding: '12px 16px',
            backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <div style={{
              fontFamily: '"DM Mono", monospace', fontSize: 14, color: '#C4B5FD', fontWeight: 600,
              minWidth: 40,
            }}>
              #{me.rank}
            </div>
            <div style={{ flex: 1, color: '#F8F8FF', fontSize: 14 }}>Sua posição</div>
            <div style={{ fontFamily: '"DM Mono", monospace', color: '#A855F7', fontSize: 14 }}>
              {me.xp_week.toLocaleString('pt-BR')} XP
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}

// ────────────────────────────────────────────────────────────
// Pódio
// ────────────────────────────────────────────────────────────
function Podium({ podium, isMobile, currentUserId }: {
  podium: LeaderboardEntry[]
  isMobile: boolean
  currentUserId?: string
}) {
  // Reordena visualmente: 2º, 1º, 3º (1º no centro)
  const ordered = [podium[1], podium[0], podium[2]].filter(Boolean) as LeaderboardEntry[]
  const heights = isMobile ? [88, 110, 76] : [120, 152, 100]
  const colors  = ['#9CA3AF', '#F59E0B', '#B45309']
  const medals  = ['🥈', '🥇', '🥉']

  return (
    <div style={{
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'center',
      gap: isMobile ? 8 : 16,
      padding: isMobile ? '8px 0 16px' : '12px 0 20px',
    }}>
      {ordered.map((entry, idx) => {
        const realRank = entry.rank
        const isMe = entry.user_id === currentUserId
        const name = nameOf(entry)
        return (
          <motion.div
            key={entry.user_id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.08 }}
            style={{
              flex: '1 1 0',
              maxWidth: isMobile ? 110 : 180,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
            }}
          >
            <div style={{
              fontSize: isMobile ? 26 : 34,
              filter: realRank === 1 ? 'drop-shadow(0 0 12px rgba(245,158,11,0.5))' : 'none',
            }}>
              {medals[idx]}
            </div>
            <div style={{
              width: isMobile ? 48 : 60, height: isMobile ? 48 : 60,
              borderRadius: '50%',
              background: `linear-gradient(135deg, ${colors[idx]}33, ${colors[idx]}11)`,
              border: `2px solid ${colors[idx]}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: '"Syne", system-ui, sans-serif',
              fontSize: isMobile ? 16 : 20,
              fontWeight: 700,
              color: '#F8F8FF',
              boxShadow: isMe ? '0 0 0 3px rgba(124,58,237,0.5)' : 'none',
            }}>
              {initials(name)}
            </div>
            <div style={{
              fontSize: isMobile ? 11 : 13,
              color: '#F8F8FF',
              fontWeight: 600,
              textAlign: 'center',
              maxWidth: '100%',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {name}{isMe && ' (você)'}
            </div>
            <div style={{
              fontFamily: '"DM Mono", monospace',
              fontSize: isMobile ? 11 : 12,
              color: colors[idx],
            }}>
              {entry.xp_week.toLocaleString('pt-BR')} XP
            </div>
            <div style={{
              width: '100%',
              height: heights[idx],
              background: `linear-gradient(180deg, ${colors[idx]}40, ${colors[idx]}10)`,
              border: `1px solid ${colors[idx]}66`,
              borderBottom: 'none',
              borderTopLeftRadius: 8,
              borderTopRightRadius: 8,
              display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
              paddingTop: 8,
              fontFamily: '"Syne", system-ui, sans-serif',
              fontSize: isMobile ? 18 : 24,
              fontWeight: 700,
              color: colors[idx],
            }}>
              {realRank}
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}

// ────────────────────────────────────────────────────────────
// Linha 4–50
// ────────────────────────────────────────────────────────────
function RankRow({ entry, isMe, isMobile }: {
  entry: LeaderboardEntry
  isMe: boolean
  isMobile: boolean
}) {
  const name = nameOf(entry)
  return (
    <div style={{
      display: 'flex', alignItems: 'center',
      padding: isMobile ? '10px 12px' : '12px 16px',
      gap: isMobile ? 10 : 14,
      background: isMe ? 'rgba(124,58,237,0.12)' : 'transparent',
      borderBottom: '1px solid rgba(255,255,255,0.04)',
    }}>
      <div style={{
        fontFamily: '"DM Mono", monospace',
        fontSize: isMobile ? 13 : 14,
        color: isMe ? '#C4B5FD' : '#6B7280',
        fontWeight: 600,
        width: isMobile ? 28 : 36,
        textAlign: 'right',
      }}>
        {entry.rank}
      </div>
      <div style={{
        width: isMobile ? 32 : 36, height: isMobile ? 32 : 36,
        borderRadius: '50%',
        background: 'rgba(124,58,237,0.18)',
        border: '1px solid rgba(124,58,237,0.3)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: isMobile ? 11 : 12,
        fontWeight: 600,
        color: '#C4B5FD',
        flexShrink: 0,
      }}>
        {initials(name)}
      </div>
      <div style={{
        flex: 1, minWidth: 0,
        fontSize: isMobile ? 13 : 14,
        color: '#F8F8FF',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }}>
        {name}{isMe && <span style={{ color: '#A855F7', fontSize: 11, marginLeft: 6 }}>(você)</span>}
      </div>
      <div style={{
        fontSize: isMobile ? 10 : 11,
        color: '#6B7280',
        background: 'rgba(255,255,255,0.04)',
        padding: '2px 6px',
        borderRadius: 4,
        fontFamily: '"DM Mono", monospace',
      }}>
        Nv.{entry.level}
      </div>
      <div style={{
        fontFamily: '"DM Mono", monospace',
        fontSize: isMobile ? 12 : 13,
        color: '#A855F7',
        minWidth: isMobile ? 56 : 70,
        textAlign: 'right',
      }}>
        {entry.xp_week.toLocaleString('pt-BR')} XP
      </div>
    </div>
  )
}
