// ============================================================
// CalcMaster — useLeaderboard
// Top 50 da semana + posição do usuário + fechamento da semana
// anterior (bônus de 200 XP creditado via RPC, idempotente).
// ============================================================
import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'

export interface LeaderboardEntry {
  user_id: string
  display_name: string | null
  email: string | null
  level: number
  xp_week: number
  rank: number
}

export interface MyRank {
  xp_week: number
  rank: number | null
  total_players: number
}

export interface LastWinner {
  week_start: string
  winner_id: string
  display_name: string | null
  xp_week: number
  bonus_amount: number
  was_new: boolean
}

export interface LeaderboardState {
  loading: boolean
  top: LeaderboardEntry[]
  me: MyRank
  lastWinner: LastWinner | null
  refresh: () => Promise<void>
}

export function useLeaderboard(userId: string | undefined): LeaderboardState {
  const [loading, setLoading] = useState(true)
  const [top, setTop] = useState<LeaderboardEntry[]>([])
  const [me, setMe] = useState<MyRank>({ xp_week: 0, rank: null, total_players: 0 })
  const [lastWinner, setLastWinner] = useState<LastWinner | null>(null)

  const load = useCallback(async () => {
    if (!userId) return
    setLoading(true)

    // 1. Fecha semana anterior (idempotente). Roda em qualquer entrada na página.
    const { data: closeData } = await (supabase as any).rpc('close_previous_week')
    const winnerRow = Array.isArray(closeData) && closeData.length > 0 ? closeData[0] : null
    if (winnerRow) setLastWinner(winnerRow as LastWinner)

    // 2. Top 50 + minha posição em paralelo
    const [topRes, meRes] = await Promise.all([
      (supabase as any).rpc('get_weekly_leaderboard'),
      (supabase as any).rpc('get_my_weekly_rank'),
    ])

    if (topRes.error)  console.error('[useLeaderboard] top error', topRes.error)
    if (meRes.error)   console.error('[useLeaderboard] me error', meRes.error)

    setTop((topRes.data ?? []) as LeaderboardEntry[])
    const meRow = Array.isArray(meRes.data) && meRes.data.length > 0
      ? meRes.data[0]
      : { xp_week: 0, rank: null, total_players: 0 }
    setMe(meRow as MyRank)

    setLoading(false)
  }, [userId])

  useEffect(() => { load() }, [load])

  // Atualiza ao receber sinal global de XP/conquista
  useEffect(() => {
    const handler = () => { load() }
    window.addEventListener('calcmaster:refresh', handler)
    return () => window.removeEventListener('calcmaster:refresh', handler)
  }, [load])

  return { loading, top, me, lastWinner, refresh: load }
}

// Próxima segunda 00:00 UTC (reset)
export function getNextResetUTC(): Date {
  const now  = new Date()
  const dow  = now.getUTCDay()           // 0=dom, 1=seg
  const days = (1 - dow + 7) % 7 || 7    // dias até próx. segunda (nunca 0)
  const next = new Date(Date.UTC(
    now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days, 0, 0, 0
  ))
  return next
}

export function formatCountdown(target: Date): string {
  const ms = Math.max(0, target.getTime() - Date.now())
  const d  = Math.floor(ms / 86_400_000)
  const h  = Math.floor((ms % 86_400_000) / 3_600_000)
  const m  = Math.floor((ms % 3_600_000) / 60_000)
  if (d > 0) return `${d}d ${h}h ${m}m`
  return `${h}h ${m}m`
}
