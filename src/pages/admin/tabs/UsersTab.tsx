// ============================================================
// CalcMaster — Admin: Users Tab
// Listagem, convite, roles e exclusão de usuários
// ============================================================

import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { supabase } from '@/lib/supabase'
import { logAudit } from '@/lib/audit'
import { adminSetUserAccess } from '@/lib/admin-access'
import { adminSetUserRole } from '@/lib/admin-role'
import { resolveEffectivePlan } from '@/lib/subscription-access'
import { useIsMobile } from '@/hooks/useIsMobile'

interface UserRow {
  id: string
  email: string
  display_name: string | null
  plan: string
  subscription_status: string | null
  subscription_started_at: string | null
  subscription_expires_at: string | null
  xp_total: number
  level: number
  streak_current: number
  created_at: string
  is_admin: boolean
}

const PLAN_CFG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  started: { label: 'Started', color: '#9CA3AF', bg: 'rgba(107,114,128,0.15)', border: 'rgba(107,114,128,0.3)' },
  pro: { label: 'Pro', color: '#A78BFA', bg: 'rgba(124,58,237,0.15)', border: 'rgba(124,58,237,0.3)' },
  plus: { label: 'Plus', color: '#F59E0B', bg: 'rgba(245,158,11,0.15)', border: 'rgba(245,158,11,0.3)' },
}

const PLAN_ORDER = ['started', 'pro', 'plus']

function fmtDate(iso: string) {
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

function getRoleErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '')
  if (raw.includes('admin_limit_reached') || raw.includes('6 administradores')) {
    return 'Limite máximo de 6 administradores atingido.'
  }
  if (raw.includes('last_admin_forbidden') || raw.includes('pelo menos 1 administrador')) {
    return 'O app precisa manter pelo menos 1 administrador ativo.'
  }
  return raw || 'Não foi possível atualizar a role de administrador.'
}

export default function UsersTab() {
  const isCompact = useIsMobile(1024)
  const [users, setUsers] = useState<UserRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [adminCount, setAdminCount] = useState(0)

  const [showInvite, setShowInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviting, setInviting] = useState(false)
  const [inviteMsg, setInviteMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const [adminId, setAdminId] = useState<string | null>(null)

  const [changing, setChanging] = useState<string | null>(null)
  const [roleBusy, setRoleBusy] = useState<string | null>(null)
  const [resending, setResending] = useState<string | null>(null)
  const [resendOk, setResendOk] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [confirmDel, setConfirmDel] = useState<string | null>(null)

  async function fetchUsers() {
    setLoading(true)

    const [profilesRes, rolesRes] = await Promise.all([
      (supabase as any)
        .from('profiles')
        .select('id, email, display_name, plan, subscription_status, subscription_started_at, subscription_expires_at, xp_total, level, streak_current, created_at')
        .order('created_at', { ascending: false })
        .limit(500),
      (supabase as any)
        .from('user_roles')
        .select('user_id, role')
        .eq('role', 'admin'),
    ])

    const adminIds = new Set<string>(((rolesRes.data as Array<{ user_id: string; role: string }>) ?? []).map(r => r.user_id))
    const merged = ((profilesRes.data as Omit<UserRow, 'is_admin'>[]) ?? []).map(user => ({
      ...user,
      is_admin: adminIds.has(user.id),
    }))

    setUsers(merged)
    setAdminCount(adminIds.size)
    setLoading(false)
  }

  useEffect(() => {
    fetchUsers()
    supabase.auth.getUser().then(({ data }) => setAdminId(data.user?.id ?? null))
  }, [])

  async function changePlan(userId: string, fromPlan: string, toPlan: string) {
    setChanging(userId)
    try {
      await adminSetUserAccess(userId, toPlan as 'started' | 'pro' | 'plus')
      const action = PLAN_ORDER.indexOf(toPlan) > PLAN_ORDER.indexOf(fromPlan) ? 'promote' : 'update'
      const targetUser = users.find(u => u.id === userId)
      await logAudit(adminId, action, 'profiles', userId, { from: fromPlan, to: toPlan, email: targetUser?.email })
      await fetchUsers()
    } finally {
      setChanging(null)
    }
  }

  async function changeAdminRole(userId: string, makeAdmin: boolean, email: string) {
    setRoleBusy(userId)
    try {
      await adminSetUserRole(userId, makeAdmin)
      await fetchUsers()
      await logAudit(adminId, makeAdmin ? 'promote_admin_ui' : 'revoke_admin_ui', 'user_roles', userId, {
        email,
        make_admin: makeAdmin,
      })
    } catch (error) {
      window.alert(getRoleErrorMessage(error))
    } finally {
      setRoleBusy(null)
    }
  }

  async function resendMagicLink(userId: string, email: string) {
    setResending(userId)
    await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/auth/callback` } })
    await logAudit(adminId, 'login', 'users', userId, { email })
    setResending(null)
    setResendOk(userId)
    setTimeout(() => setResendOk(null), 3000)
  }

  async function inviteUser() {
    const em = inviteEmail.trim().toLowerCase()
    if (!em || !em.includes('@')) {
      setInviteMsg({ ok: false, text: 'E-mail inválido.' })
      return
    }
    setInviting(true)
    setInviteMsg(null)
    const { error } = await supabase.auth.signInWithOtp({
      email: em,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    setInviting(false)
    if (error) {
      setInviteMsg({ ok: false, text: `Erro: ${error.message}` })
    } else {
      await logAudit(adminId, 'create', 'users', null, { email: em })
      setInviteMsg({ ok: true, text: `Link de acesso enviado para ${em}. O usuário aparecerá aqui após o primeiro login.` })
      setInviteEmail('')
    }
  }

  async function deleteUser(userId: string) {
    setDeleting(userId)
    const targetUser = users.find(u => u.id === userId)
    const { error } = await supabase.functions.invoke('admin-delete-user', {
      body: { userId },
    })

    if (error) {
      console.error('[admin-delete-user] failed:', error)
      window.alert(`Nao foi possivel excluir ${targetUser?.email ?? 'o usuario'}. Tente novamente ou verifique os logs.`)
      setDeleting(null)
      return
    }

    setDeleting(null)
    setConfirmDel(null)
    await fetchUsers()
  }

  const filtered = users.filter(u =>
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    (u.display_name ?? '').toLowerCase().includes(search.toLowerCase())
  )

  const th: CSSProperties = {
    padding: '10px 14px',
    textAlign: 'left',
    fontFamily: '"Outfit", system-ui, sans-serif',
    fontSize: 12,
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: 600,
  }

  const td: CSSProperties = { padding: '11px 14px' }

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 22, color: '#F8F8FF', margin: '0 0 4px', fontWeight: 700 }}>Usuários</h2>
          <p style={{ fontSize: 13, color: '#9CA3AF', margin: 0 }}>
            {loading ? '...' : `${users.length} usuários cadastrados · ${adminCount}/6 admins`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Buscar por email ou nome..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#F8F8FF', fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 14, padding: '8px 13px', width: isCompact ? '100%' : 220, outline: 'none' }}
          />
          <button
            onClick={() => { setShowInvite(v => !v); setInviteMsg(null) }}
            style={{ padding: '8px 18px', background: 'rgba(124,58,237,0.2)', border: '1px solid rgba(124,58,237,0.5)', borderRadius: 8, color: '#A78BFA', fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
          >
            + Convidar usuário
          </button>
        </div>
      </div>

      {showInvite && (
        <div style={{ background: '#12121A', border: '1px solid rgba(124,58,237,0.3)', borderRadius: 14, padding: '20px 24px', marginBottom: 20 }}>
          <h3 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 15, fontWeight: 700, color: '#F8F8FF', margin: '0 0 10px' }}>Convidar novo usuário</h3>
          <p style={{ fontSize: 12, color: '#9CA3AF', margin: '0 0 14px' }}>
            Envia um link de acesso para o e-mail informado. O usuário aparecerá na lista após o primeiro login.
          </p>
          <div style={{ display: 'flex', gap: 10, alignItems: isCompact ? 'stretch' : 'center', flexDirection: isCompact ? 'column' : 'row', width: '100%' }}>
            <input
              type="email"
              placeholder="email@exemplo.com"
              value={inviteEmail}
              onChange={e => setInviteEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && inviteUser()}
              style={{ flex: 1, background: '#0A0A0F', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, color: '#F8F8FF', fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 14, padding: '9px 14px', outline: 'none' }}
            />
            <button
              onClick={inviteUser}
              disabled={inviting}
              style={{ padding: '9px 20px', background: 'linear-gradient(135deg,#7C3AED,#6D28D9)', border: 'none', borderRadius: 8, color: '#fff', fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 13, fontWeight: 600, cursor: inviting ? 'not-allowed' : 'pointer', opacity: inviting ? 0.6 : 1 }}
            >
              {inviting ? 'Enviando...' : 'Enviar link'}
            </button>
          </div>
          {inviteMsg && (
            <p style={{ fontSize: 12, color: inviteMsg.ok ? '#10B981' : '#EF4444', margin: '10px 0 0', lineHeight: 1.5 }}>
              {inviteMsg.ok ? '✓ ' : '✕ '}{inviteMsg.text}
            </p>
          )}
        </div>
      )}

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}>
          <div style={{ width: 36, height: 36, border: '3px solid rgba(124,58,237,0.3)', borderTopColor: '#7C3AED', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      ) : isCompact ? (
        <div style={{ display: 'grid', gap: 12 }}>
          {filtered.map(u => {
            const effectivePlan = resolveEffectivePlan(u)
            const pc = PLAN_CFG[effectivePlan] ?? PLAN_CFG.started
            const isDel = deleting === u.id
            const isConf = confirmDel === u.id
            const isRoleBusy = roleBusy === u.id

            return (
              <div key={u.id} style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#9CA3AF', wordBreak: 'break-word' }}>{u.email}</div>
                    <div style={{ fontSize: 14, color: '#F8F8FF', fontWeight: 600, marginTop: 4 }}>{u.display_name ?? 'Sem nome'}</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
                    <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: pc.bg, color: pc.color, border: `1px solid ${pc.border}`, whiteSpace: 'nowrap' }}>
                      {effectivePlan}
                    </span>
                    {u.is_admin && (
                      <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: 'rgba(245,158,11,0.12)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.35)', whiteSpace: 'nowrap' }}>
                        Admin
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginBottom: 12 }}>
                  {[
                    { label: 'Status', value: effectivePlan !== 'started' ? 'Ativo' : 'Gratuito' },
                    { label: 'Role', value: u.is_admin ? 'Admin' : 'Usuário' },
                    { label: 'Desde', value: u.created_at ? fmtDate(u.created_at) : '—' },
                    { label: 'XP', value: (u.xp_total ?? 0).toLocaleString('pt-BR') },
                    { label: 'Nível', value: String(u.level ?? 1) },
                    { label: 'Streak', value: String(u.streak_current ?? 0) },
                  ].map(item => (
                    <div key={item.label} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 10, padding: '9px 10px' }}>
                      <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 4 }}>{item.label}</div>
                      <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#F8F8FF', wordBreak: 'break-word' }}>{item.value}</div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => changeAdminRole(u.id, !u.is_admin, u.email)}
                    disabled={isRoleBusy}
                    style={{ padding: '7px 10px', background: u.is_admin ? 'rgba(245,158,11,0.12)' : 'rgba(59,130,246,0.12)', border: `1px solid ${u.is_admin ? 'rgba(245,158,11,0.35)' : 'rgba(59,130,246,0.35)'}`, borderRadius: 9, color: u.is_admin ? '#F59E0B' : '#60A5FA', fontSize: 12, fontWeight: 600, cursor: isRoleBusy ? 'not-allowed' : 'pointer', opacity: isRoleBusy ? 0.6 : 1 }}>
                    {isRoleBusy ? '...' : u.is_admin ? 'Remover Admin' : 'Tornar Admin'}
                  </button>

                  {PLAN_ORDER.filter(p => p !== effectivePlan).map(p => {
                    const isDowngrade = PLAN_ORDER.indexOf(p) < PLAN_ORDER.indexOf(effectivePlan)
                    const planMeta = PLAN_CFG[p]
                    const btnColor = isDowngrade ? '#EF4444' : planMeta.color
                    const btnBg = isDowngrade ? 'rgba(239,68,68,0.1)' : planMeta.bg
                    const btnBorder = isDowngrade ? 'rgba(239,68,68,0.35)' : planMeta.border
                    const arrow = isDowngrade ? '↓' : '↑'
                    return (
                      <button
                        key={p}
                        onClick={() => {
                          if (isDowngrade && !window.confirm(`Rebaixar ${u.email} para ${planMeta.label}?`)) return
                          changePlan(u.id, effectivePlan, p)
                        }}
                        disabled={changing === u.id}
                        style={{ padding: '7px 10px', background: btnBg, border: `1px solid ${btnBorder}`, borderRadius: 9, color: btnColor, fontSize: 12, fontWeight: 600, cursor: changing === u.id ? 'not-allowed' : 'pointer', opacity: changing === u.id ? 0.6 : 1 }}
                      >
                        {changing === u.id ? '...' : `${arrow} ${planMeta.label}`}
                      </button>
                    )
                  })}

                  <button
                    onClick={() => resendMagicLink(u.id, u.email)}
                    disabled={resending === u.id}
                    style={{ padding: '7px 10px', background: resendOk === u.id ? 'rgba(16,185,129,0.12)' : 'rgba(124,58,237,0.12)', border: `1px solid ${resendOk === u.id ? 'rgba(16,185,129,0.35)' : 'rgba(124,58,237,0.35)'}`, borderRadius: 9, color: resendOk === u.id ? '#10B981' : '#A78BFA', fontSize: 12, fontWeight: 600, cursor: resending === u.id ? 'not-allowed' : 'pointer', opacity: resending === u.id ? 0.6 : 1 }}
                  >
                    {resending === u.id ? '...' : resendOk === u.id ? '✓ Enviado' : 'Magic Link'}
                  </button>

                  {isConf ? (
                    <>
                      <button
                        onClick={() => deleteUser(u.id)}
                        disabled={isDel}
                        style={{ padding: '7px 10px', background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.5)', borderRadius: 9, color: '#EF4444', fontSize: 12, fontWeight: 700, cursor: isDel ? 'not-allowed' : 'pointer' }}
                      >
                        {isDel ? '...' : 'Confirmar exclusão'}
                      </button>
                      <button
                        onClick={() => setConfirmDel(null)}
                        style={{ padding: '7px 10px', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 9, color: '#6B7280', fontSize: 12, cursor: 'pointer' }}
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setConfirmDel(u.id)}
                      style={{ padding: '7px 10px', background: 'transparent', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 9, color: '#EF4444', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Excluir
                    </button>
                  )}
                </div>
              </div>
            )
          })}
          {filtered.length === 0 && (
            <div style={{ padding: 40, textAlign: 'center', color: '#6B7280', fontSize: 14 }}>Nenhum usuário encontrado.</div>
          )}
        </div>
      ) : (
        <div className="table-scroll" style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, overflow: 'hidden' }}>
          <table style={{ width: '100%', minWidth: 1120, borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['Email', 'Nome', 'Plano', 'Role', 'Status', 'XP', 'Nível', 'Streak', 'Desde', 'Ações'].map(h => (
                  <th key={h} style={th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((u, i) => {
                const effectivePlan = resolveEffectivePlan(u)
                const pc = PLAN_CFG[effectivePlan] ?? PLAN_CFG.started
                const isDel = deleting === u.id
                const isConf = confirmDel === u.id
                const isRoleBusy = roleBusy === u.id

                return (
                  <tr key={u.id} style={{ borderBottom: i < filtered.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                    <td style={{ ...td, fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#9CA3AF' }}>{u.email}</td>
                    <td style={{ ...td, fontSize: 13, color: '#F8F8FF' }}>{u.display_name ?? '—'}</td>
                    <td style={td}>
                      <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600, background: pc.bg, color: pc.color, border: `1px solid ${pc.border}` }}>
                        {effectivePlan}
                      </span>
                    </td>
                    <td style={td}>
                      {u.is_admin ? (
                        <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: 'rgba(245,158,11,0.12)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.35)' }}>
                          Admin
                        </span>
                      ) : (
                        <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600, background: 'rgba(255,255,255,0.05)', color: '#9CA3AF', border: '1px solid rgba(255,255,255,0.08)' }}>
                          Usuário
                        </span>
                      )}
                    </td>
                    <td style={td}>
                      {effectivePlan !== 'started' ? (
                        <span style={{ display: 'inline-block', padding: '2px 9px', borderRadius: 6, fontSize: 11, fontWeight: 600, background: 'rgba(16,185,129,0.15)', color: '#10B981', border: '1px solid rgba(16,185,129,0.35)' }}>Ativo</span>
                      ) : (
                        <span style={{ display: 'inline-block', padding: '2px 9px', borderRadius: 6, fontSize: 11, fontWeight: 600, background: 'rgba(107,114,128,0.12)', color: '#9CA3AF', border: '1px solid rgba(107,114,128,0.3)' }}>Gratuito</span>
                      )}
                    </td>
                    <td style={{ ...td, fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#F8F8FF' }}>{(u.xp_total ?? 0).toLocaleString('pt-BR')}</td>
                    <td style={{ ...td, fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#F8F8FF' }}>{u.level ?? 1}</td>
                    <td style={{ ...td, fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#F8F8FF' }}>{u.streak_current ?? 0}</td>
                    <td style={{ ...td, fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#6B7280' }}>{u.created_at ? fmtDate(u.created_at) : '—'}</td>
                    <td style={td}>
                      <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
                        <button
                          onClick={() => changeAdminRole(u.id, !u.is_admin, u.email)}
                          disabled={isRoleBusy}
                          style={{ padding: '4px 10px', background: u.is_admin ? 'rgba(245,158,11,0.12)' : 'rgba(59,130,246,0.12)', border: `1px solid ${u.is_admin ? 'rgba(245,158,11,0.35)' : 'rgba(59,130,246,0.35)'}`, borderRadius: 7, color: u.is_admin ? '#F59E0B' : '#60A5FA', fontSize: 11, fontWeight: 600, cursor: isRoleBusy ? 'not-allowed' : 'pointer', opacity: isRoleBusy ? 0.6 : 1, whiteSpace: 'nowrap' }}>
                          {isRoleBusy ? '...' : u.is_admin ? 'Remover Admin' : 'Tornar Admin'}
                        </button>

                        {PLAN_ORDER.filter(p => p !== effectivePlan).map(p => {
                          const isDowngrade = PLAN_ORDER.indexOf(p) < PLAN_ORDER.indexOf(effectivePlan)
                          const planMeta = PLAN_CFG[p]
                          const btnColor = isDowngrade ? '#EF4444' : planMeta.color
                          const btnBg = isDowngrade ? 'rgba(239,68,68,0.1)' : planMeta.bg
                          const btnBorder = isDowngrade ? 'rgba(239,68,68,0.35)' : planMeta.border
                          const arrow = isDowngrade ? '↓' : '↑'
                          return (
                            <button
                              key={p}
                              onClick={() => {
                                if (isDowngrade && !window.confirm(`Rebaixar ${u.email} para ${planMeta.label}?`)) return
                                changePlan(u.id, effectivePlan, p)
                              }}
                              disabled={changing === u.id}
                              style={{ padding: '4px 10px', background: btnBg, border: `1px solid ${btnBorder}`, borderRadius: 7, color: btnColor, fontSize: 11, fontWeight: 600, cursor: changing === u.id ? 'not-allowed' : 'pointer', opacity: changing === u.id ? 0.6 : 1, whiteSpace: 'nowrap' }}
                            >
                              {changing === u.id ? '...' : `${arrow} ${planMeta.label}`}
                            </button>
                          )
                        })}

                        <button
                          onClick={() => resendMagicLink(u.id, u.email)}
                          disabled={resending === u.id}
                          style={{ padding: '4px 10px', background: resendOk === u.id ? 'rgba(16,185,129,0.12)' : 'rgba(124,58,237,0.12)', border: `1px solid ${resendOk === u.id ? 'rgba(16,185,129,0.35)' : 'rgba(124,58,237,0.35)'}`, borderRadius: 7, color: resendOk === u.id ? '#10B981' : '#A78BFA', fontSize: 11, fontWeight: 600, cursor: resending === u.id ? 'not-allowed' : 'pointer', opacity: resending === u.id ? 0.6 : 1, whiteSpace: 'nowrap' }}
                        >
                          {resending === u.id ? '...' : resendOk === u.id ? '✓ Enviado' : 'Magic Link'}
                        </button>

                        {isConf ? (
                          <>
                            <button
                              onClick={() => deleteUser(u.id)}
                              disabled={isDel}
                              style={{ padding: '4px 10px', background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.5)', borderRadius: 7, color: '#EF4444', fontSize: 11, fontWeight: 700, cursor: isDel ? 'not-allowed' : 'pointer' }}
                            >
                              {isDel ? '...' : 'Confirmar'}
                            </button>
                            <button
                              onClick={() => setConfirmDel(null)}
                              style={{ padding: '4px 8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 7, color: '#6B7280', fontSize: 11, cursor: 'pointer' }}
                            >
                              Cancelar
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => setConfirmDel(u.id)}
                            style={{ padding: '4px 10px', background: 'transparent', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 7, color: '#EF4444', fontSize: 11, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
                          >
                            Excluir
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div style={{ padding: 40, textAlign: 'center', color: '#6B7280', fontSize: 14 }}>Nenhum usuário encontrado.</div>
          )}
        </div>
      )}
    </div>
  )
}
