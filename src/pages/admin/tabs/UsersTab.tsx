import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { LineChart, Mail, Shield, Trash2, UserCog, UserPlus, Users as UsersIcon, Zap } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { logAudit } from '@/lib/audit'
import { adminSetUserAccess } from '@/lib/admin-access'
import { adminSetUserRole } from '@/lib/admin-role'
import { resolveEffectivePlan } from '@/lib/subscription-access'
import { useIsMobile } from '@/hooks/useIsMobile'
import UserProgressModal from '../components/UserProgressModal'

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
    return 'Limite maximo de 6 administradores atingido.'
  }
  if (raw.includes('last_admin_forbidden') || raw.includes('pelo menos 1 administrador')) {
    return 'O app precisa manter pelo menos 1 administrador ativo.'
  }
  return raw || 'Nao foi possivel atualizar a role de administrador.'
}

function smallButtonStyle(colors: {
  bg: string
  border: string
  color: string
  disabled?: boolean
}): CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 32,
    padding: '7px 10px',
    borderRadius: 10,
    border: `1px solid ${colors.border}`,
    background: colors.bg,
    color: colors.color,
    fontSize: 12,
    fontWeight: 600,
    cursor: colors.disabled ? 'not-allowed' : 'pointer',
    opacity: colors.disabled ? 0.55 : 1,
    whiteSpace: 'nowrap',
  }
}

export default function UsersTab() {
  const isPhone = useIsMobile(768)
  const isTabletOrDown = useIsMobile(1440)
  const [progressUser, setProgressUser] = useState<{ id: string; email: string; display_name: string | null } | null>(null)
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

    const adminIds = new Set<string>(((rolesRes.data as Array<{ user_id: string; role: string }>) ?? []).map(role => role.user_id))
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
      const targetUser = users.find(user => user.id === userId)
      await logAudit(adminId, action, 'profiles', userId, { from: fromPlan, to: toPlan, email: targetUser?.email })
      await fetchUsers()
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error ?? 'erro desconhecido')
      console.error('[admin-manage-access] failed:', error)
      window.alert(`Falha ao alterar plano: ${msg}`)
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
    const normalizedEmail = inviteEmail.trim().toLowerCase()
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setInviteMsg({ ok: false, text: 'E-mail invalido.' })
      return
    }

    setInviting(true)
    setInviteMsg(null)
    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    setInviting(false)

    if (error) {
      setInviteMsg({ ok: false, text: `Erro: ${error.message}` })
      return
    }

    await logAudit(adminId, 'create', 'users', null, { email: normalizedEmail })
    setInviteMsg({
      ok: true,
      text: `Link de acesso enviado para ${normalizedEmail}. O usuario aparecera aqui apos o primeiro login.`,
    })
    setInviteEmail('')
  }

  async function deleteUser(userId: string) {
    setDeleting(userId)
    const targetUser = users.find(user => user.id === userId)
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

  const filtered = useMemo(() => {
    return users.filter(user =>
      user.email?.toLowerCase().includes(search.toLowerCase())
      || (user.display_name ?? '').toLowerCase().includes(search.toLowerCase())
    )
  }, [users, search])

  const paidUsers = useMemo(
    () => users.filter(user => resolveEffectivePlan(user) !== 'started').length,
    [users],
  )

  const startedUsers = users.length - paidUsers

  return (
    <div style={{ fontFamily: '"Outfit", system-ui, sans-serif' }}>
      {progressUser && (
        <UserProgressModal
          userId={progressUser.id}
          userEmail={progressUser.email}
          userDisplayName={progressUser.display_name}
          onClose={() => setProgressUser(null)}
        />
      )}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isPhone ? '1fr' : 'repeat(4, minmax(0, 1fr))',
          gap: 12,
          marginBottom: 20,
        }}
      >
        {[
          { label: 'Usuarios', value: users.length, tone: '#F8F8FF', icon: UsersIcon },
          { label: 'Admins', value: `${adminCount}/6`, tone: '#F59E0B', icon: Shield },
          { label: 'Pagantes', value: paidUsers, tone: '#10B981', icon: Zap },
          { label: 'Started', value: startedUsers, tone: '#9CA3AF', icon: Mail },
        ].map(item => {
          const Icon = item.icon
          return (
            <div
              key={item.label}
              style={{
                background: '#12121A',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 18,
                padding: '16px 18px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ fontSize: 12, color: '#9CA3AF' }}>{item.label}</div>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.05)',
                    display: 'grid',
                    placeItems: 'center',
                    color: item.tone,
                  }}
                >
                  <Icon size={16} />
                </div>
              </div>
              <div style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 24, color: item.tone, lineHeight: 1 }}>
                {item.value}
              </div>
            </div>
          )
        })}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 14,
          flexWrap: 'wrap',
          marginBottom: 18,
        }}
      >
        <div>
          <h2 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 24, color: '#F8F8FF', margin: '0 0 6px', fontWeight: 700 }}>
            Usuarios
          </h2>
          <p style={{ fontSize: 14, color: '#9CA3AF', margin: 0 }}>
            Gestao de contas, convite por magic link e promocao administrativa.
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            width: isPhone ? '100%' : 'auto',
          }}
        >
          <input
            type="text"
            placeholder="Buscar por email ou nome..."
            value={search}
            onChange={event => setSearch(event.target.value)}
            style={{
              minWidth: isPhone ? '100%' : 250,
              flex: isPhone ? '1 1 100%' : '0 0 auto',
              background: '#12121A',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 12,
              color: '#F8F8FF',
              fontFamily: '"Outfit", system-ui, sans-serif',
              fontSize: 14,
              padding: '11px 14px',
              outline: 'none',
            }}
          />
          <button
            onClick={() => {
              setShowInvite(current => !current)
              setInviteMsg(null)
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '11px 14px',
              background: 'rgba(124,58,237,0.18)',
              border: '1px solid rgba(124,58,237,0.34)',
              borderRadius: 12,
              color: '#C4B5FD',
              fontFamily: '"Outfit", system-ui, sans-serif',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <UserPlus size={15} />
            Convidar usuario
          </button>
        </div>
      </div>

      {showInvite && (
        <div
          style={{
            background: 'linear-gradient(180deg, rgba(18,18,26,1), rgba(18,18,26,0.84))',
            border: '1px solid rgba(124,58,237,0.24)',
            borderRadius: 18,
            padding: isPhone ? 16 : 20,
            marginBottom: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                background: 'rgba(124,58,237,0.16)',
                border: '1px solid rgba(124,58,237,0.28)',
                display: 'grid',
                placeItems: 'center',
                color: '#C4B5FD',
              }}
            >
              <Mail size={16} />
            </div>
            <div>
              <div style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 16, fontWeight: 700 }}>Enviar convite</div>
              <div style={{ fontSize: 12, color: '#9CA3AF' }}>
                O usuario recebera um magic link e surgira na lista depois do primeiro login.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexDirection: isPhone ? 'column' : 'row' }}>
            <input
              type="email"
              placeholder="email@exemplo.com"
              value={inviteEmail}
              onChange={event => setInviteEmail(event.target.value)}
              onKeyDown={event => event.key === 'Enter' && inviteUser()}
              style={{
                flex: 1,
                background: '#0A0A0F',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 12,
                color: '#F8F8FF',
                fontFamily: '"Outfit", system-ui, sans-serif',
                fontSize: 14,
                padding: '11px 14px',
                outline: 'none',
              }}
            />
            <button
              onClick={inviteUser}
              disabled={inviting}
              style={{
                padding: '11px 16px',
                background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
                border: 'none',
                borderRadius: 12,
                color: '#FFFFFF',
                fontFamily: '"Outfit", system-ui, sans-serif',
                fontSize: 13,
                fontWeight: 700,
                cursor: inviting ? 'not-allowed' : 'pointer',
                opacity: inviting ? 0.6 : 1,
              }}
            >
              {inviting ? 'Enviando...' : 'Enviar link'}
            </button>
          </div>

          {inviteMsg && (
            <div
              style={{
                marginTop: 12,
                padding: '10px 12px',
                borderRadius: 12,
                border: `1px solid ${inviteMsg.ok ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                background: inviteMsg.ok ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
                color: inviteMsg.ok ? '#34D399' : '#F87171',
                fontSize: 12,
              }}
            >
              {inviteMsg.text}
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}>
          <div style={{ width: 36, height: 36, border: '3px solid rgba(124,58,237,0.3)', borderTopColor: '#7C3AED', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      ) : isTabletOrDown ? (
        <div style={{ display: 'grid', gap: 12 }}>
          {filtered.map(user => {
            const effectivePlan = resolveEffectivePlan(user)
            const planMeta = PLAN_CFG[effectivePlan] ?? PLAN_CFG.started
            const isRoleBusy = roleBusy === user.id
            const isDeleting = deleting === user.id
            const isConfirmingDelete = confirmDel === user.id

            return (
              <div
                key={user.id}
                style={{
                  background: '#12121A',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 18,
                  padding: isPhone ? 14 : 16,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#9CA3AF', wordBreak: 'break-word' }}>
                      {user.email}
                    </div>
                    <div style={{ marginTop: 4, fontSize: 15, fontWeight: 600 }}>
                      {user.display_name ?? 'Sem nome'}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                    <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: planMeta.bg, color: planMeta.color, border: `1px solid ${planMeta.border}` }}>
                      {planMeta.label}
                    </span>
                    {user.is_admin && (
                      <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: 'rgba(245,158,11,0.12)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.35)' }}>
                        Admin
                      </span>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: isPhone ? '1fr 1fr' : 'repeat(4, minmax(0, 1fr))',
                    gap: 10,
                    marginBottom: 14,
                  }}
                >
                  {[
                    { label: 'Status', value: effectivePlan === 'started' ? 'Gratuito' : 'Ativo', color: effectivePlan === 'started' ? '#9CA3AF' : '#10B981' },
                    { label: 'Nivel', value: String(user.level ?? 1) },
                    { label: 'XP', value: (user.xp_total ?? 0).toLocaleString('pt-BR') },
                    { label: 'Cadastro', value: fmtDate(user.created_at) },
                  ].map(item => (
                    <div
                      key={item.label}
                      style={{
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.05)',
                        borderRadius: 12,
                        padding: '10px 11px',
                      }}
                    >
                      <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 4 }}>{item.label}</div>
                      <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: item.color ?? '#F8F8FF' }}>{item.value}</div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      onClick={() => setProgressUser({ id: user.id, email: user.email, display_name: user.display_name })}
                      style={smallButtonStyle({
                        bg: 'rgba(16,185,129,0.12)',
                        border: 'rgba(16,185,129,0.35)',
                        color: '#34D399',
                      })}
                    >
                      <LineChart size={14} />
                      Progresso
                    </button>

                    <button
                      onClick={() => changeAdminRole(user.id, !user.is_admin, user.email)}
                      disabled={isRoleBusy}
                      style={smallButtonStyle({
                        bg: user.is_admin ? 'rgba(245,158,11,0.12)' : 'rgba(59,130,246,0.12)',
                        border: user.is_admin ? 'rgba(245,158,11,0.35)' : 'rgba(59,130,246,0.35)',
                        color: user.is_admin ? '#F59E0B' : '#60A5FA',
                        disabled: isRoleBusy,
                      })}
                    >
                      <UserCog size={14} />
                      {isRoleBusy ? '...' : user.is_admin ? 'Remover Admin' : 'Tornar Admin'}
                    </button>

                    <button
                      onClick={() => resendMagicLink(user.id, user.email)}
                      disabled={resending === user.id}
                      style={smallButtonStyle({
                        bg: resendOk === user.id ? 'rgba(16,185,129,0.12)' : 'rgba(124,58,237,0.12)',
                        border: resendOk === user.id ? 'rgba(16,185,129,0.35)' : 'rgba(124,58,237,0.35)',
                        color: resendOk === user.id ? '#10B981' : '#A78BFA',
                        disabled: resending === user.id,
                      })}
                    >
                      <Mail size={14} />
                      {resending === user.id ? '...' : resendOk === user.id ? 'Enviado' : 'Magic Link'}
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {PLAN_ORDER.filter(plan => plan !== effectivePlan).map(plan => {
                      const isDowngrade = PLAN_ORDER.indexOf(plan) < PLAN_ORDER.indexOf(effectivePlan)
                      const targetMeta = PLAN_CFG[plan]

                      return (
                        <button
                          key={plan}
                          onClick={() => {
                            if (isDowngrade && !window.confirm(`Rebaixar ${user.email} para ${targetMeta.label}?`)) return
                            changePlan(user.id, effectivePlan, plan)
                          }}
                          disabled={changing === user.id}
                          style={smallButtonStyle({
                            bg: isDowngrade ? 'rgba(239,68,68,0.1)' : targetMeta.bg,
                            border: isDowngrade ? 'rgba(239,68,68,0.35)' : targetMeta.border,
                            color: isDowngrade ? '#F87171' : targetMeta.color,
                            disabled: changing === user.id,
                          })}
                        >
                          {changing === user.id ? '...' : `${isDowngrade ? '↓' : '↑'} ${targetMeta.label}`}
                        </button>
                      )
                    })}

                    {isConfirmingDelete ? (
                      <>
                        <button
                          onClick={() => deleteUser(user.id)}
                          disabled={isDeleting}
                          style={smallButtonStyle({
                            bg: 'rgba(239,68,68,0.18)',
                            border: 'rgba(239,68,68,0.4)',
                            color: '#F87171',
                            disabled: isDeleting,
                          })}
                        >
                          <Trash2 size={14} />
                          {isDeleting ? '...' : 'Confirmar'}
                        </button>
                        <button
                          onClick={() => setConfirmDel(null)}
                          style={smallButtonStyle({
                            bg: 'transparent',
                            border: 'rgba(255,255,255,0.12)',
                            color: '#9CA3AF',
                          })}
                        >
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setConfirmDel(user.id)}
                        style={smallButtonStyle({
                          bg: 'transparent',
                          border: 'rgba(239,68,68,0.24)',
                          color: '#F87171',
                        })}
                      >
                        <Trash2 size={14} />
                        Excluir
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}

          {filtered.length === 0 && (
            <div
              style={{
                padding: 40,
                borderRadius: 18,
                background: '#12121A',
                border: '1px solid rgba(255,255,255,0.08)',
                textAlign: 'center',
                color: '#6B7280',
              }}
            >
              Nenhum usuario encontrado.
            </div>
          )}
        </div>
      ) : (
        <div
          style={{
            background: '#12121A',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 20,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(240px, 1.4fr) 100px 90px 130px 120px minmax(360px, 1.2fr)',
              gap: 16,
              padding: '14px 18px',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              color: '#9CA3AF',
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: 1,
            }}
          >
            <span>Conta</span>
            <span>Plano</span>
            <span>Role</span>
            <span>Progresso</span>
            <span>Cadastro</span>
            <span>Acoes</span>
          </div>

          {filtered.map((user, index) => {
            const effectivePlan = resolveEffectivePlan(user)
            const planMeta = PLAN_CFG[effectivePlan] ?? PLAN_CFG.started
            const isRoleBusy = roleBusy === user.id
            const isDeleting = deleting === user.id
            const isConfirmingDelete = confirmDel === user.id

            return (
              <div
                key={user.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(240px, 1.4fr) 100px 90px 130px 120px minmax(360px, 1.2fr)',
                  gap: 16,
                  padding: '16px 18px',
                  alignItems: 'center',
                  borderBottom: index < filtered.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#B8BBD0', wordBreak: 'break-word' }}>
                    {user.email}
                  </div>
                  <div style={{ marginTop: 4, fontSize: 14, fontWeight: 600, color: '#F8F8FF' }}>
                    {user.display_name ?? 'Sem nome'}
                  </div>
                </div>

                <span style={{ display: 'inline-flex', width: 'fit-content', padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: planMeta.bg, color: planMeta.color, border: `1px solid ${planMeta.border}` }}>
                  {planMeta.label}
                </span>

                <span
                  style={{
                    display: 'inline-flex',
                    width: 'fit-content',
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 700,
                    background: user.is_admin ? 'rgba(245,158,11,0.12)' : 'rgba(255,255,255,0.04)',
                    color: user.is_admin ? '#F59E0B' : '#9CA3AF',
                    border: user.is_admin ? '1px solid rgba(245,158,11,0.35)' : '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  {user.is_admin ? 'Admin' : 'Usuario'}
                </span>

                <div>
                  <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#F8F8FF' }}>
                    XP {(user.xp_total ?? 0).toLocaleString('pt-BR')}
                  </div>
                  <div style={{ marginTop: 4, fontSize: 12, color: '#9CA3AF' }}>
                    Nivel {user.level ?? 1} · Streak {user.streak_current ?? 0}
                  </div>
                </div>

                <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#9CA3AF' }}>
                  {fmtDate(user.created_at)}
                </div>

                <div style={{ display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      onClick={() => setProgressUser({ id: user.id, email: user.email, display_name: user.display_name })}
                      style={smallButtonStyle({
                        bg: 'rgba(16,185,129,0.12)',
                        border: 'rgba(16,185,129,0.35)',
                        color: '#34D399',
                      })}
                    >
                      <LineChart size={14} />
                      Progresso
                    </button>

                    <button
                      onClick={() => changeAdminRole(user.id, !user.is_admin, user.email)}
                      disabled={isRoleBusy}
                      style={smallButtonStyle({
                        bg: user.is_admin ? 'rgba(245,158,11,0.12)' : 'rgba(59,130,246,0.12)',
                        border: user.is_admin ? 'rgba(245,158,11,0.35)' : 'rgba(59,130,246,0.35)',
                        color: user.is_admin ? '#F59E0B' : '#60A5FA',
                        disabled: isRoleBusy,
                      })}
                    >
                      <UserCog size={14} />
                      {isRoleBusy ? '...' : user.is_admin ? 'Remover Admin' : 'Tornar Admin'}
                    </button>

                    <button
                      onClick={() => resendMagicLink(user.id, user.email)}
                      disabled={resending === user.id}
                      style={smallButtonStyle({
                        bg: resendOk === user.id ? 'rgba(16,185,129,0.12)' : 'rgba(124,58,237,0.12)',
                        border: resendOk === user.id ? 'rgba(16,185,129,0.35)' : 'rgba(124,58,237,0.35)',
                        color: resendOk === user.id ? '#10B981' : '#A78BFA',
                        disabled: resending === user.id,
                      })}
                    >
                      <Mail size={14} />
                      {resending === user.id ? '...' : resendOk === user.id ? 'Enviado' : 'Magic Link'}
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {PLAN_ORDER.filter(plan => plan !== effectivePlan).map(plan => {
                      const isDowngrade = PLAN_ORDER.indexOf(plan) < PLAN_ORDER.indexOf(effectivePlan)
                      const targetMeta = PLAN_CFG[plan]

                      return (
                        <button
                          key={plan}
                          onClick={() => {
                            if (isDowngrade && !window.confirm(`Rebaixar ${user.email} para ${targetMeta.label}?`)) return
                            changePlan(user.id, effectivePlan, plan)
                          }}
                          disabled={changing === user.id}
                          style={smallButtonStyle({
                            bg: isDowngrade ? 'rgba(239,68,68,0.1)' : targetMeta.bg,
                            border: isDowngrade ? 'rgba(239,68,68,0.35)' : targetMeta.border,
                            color: isDowngrade ? '#F87171' : targetMeta.color,
                            disabled: changing === user.id,
                          })}
                        >
                          {changing === user.id ? '...' : `${isDowngrade ? '↓' : '↑'} ${targetMeta.label}`}
                        </button>
                      )
                    })}

                    {isConfirmingDelete ? (
                      <>
                        <button
                          onClick={() => deleteUser(user.id)}
                          disabled={isDeleting}
                          style={smallButtonStyle({
                            bg: 'rgba(239,68,68,0.18)',
                            border: 'rgba(239,68,68,0.4)',
                            color: '#F87171',
                            disabled: isDeleting,
                          })}
                        >
                          <Trash2 size={14} />
                          {isDeleting ? '...' : 'Confirmar'}
                        </button>
                        <button
                          onClick={() => setConfirmDel(null)}
                          style={smallButtonStyle({
                            bg: 'transparent',
                            border: 'rgba(255,255,255,0.12)',
                            color: '#9CA3AF',
                          })}
                        >
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setConfirmDel(user.id)}
                        style={smallButtonStyle({
                          bg: 'transparent',
                          border: 'rgba(239,68,68,0.24)',
                          color: '#F87171',
                        })}
                      >
                        <Trash2 size={14} />
                        Excluir
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}

          {filtered.length === 0 && (
            <div style={{ padding: 40, textAlign: 'center', color: '#6B7280' }}>
              Nenhum usuario encontrado.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
