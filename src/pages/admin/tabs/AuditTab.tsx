// ============================================================
// CalcMaster — Admin: Audit Tab (ETAPA 8)
// ============================================================

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useIsMobile } from '@/hooks/useIsMobile'

interface AuditRow {
  id: string
  actor_id: string | null
  action: string
  entity: string
  entity_id: string | null
  meta: Record<string, unknown> | null
  created_at: string
}

const ACTION_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  create: { bg: 'rgba(16,185,129,0.15)', color: '#10B981', border: 'rgba(16,185,129,0.35)' },
  update: { bg: 'rgba(124,58,237,0.15)', color: '#7C3AED', border: 'rgba(124,58,237,0.35)' },
  delete: { bg: 'rgba(239,68,68,0.15)',  color: '#EF4444', border: 'rgba(239,68,68,0.35)'  },
  login:  { bg: 'rgba(245,158,11,0.15)', color: '#F59E0B', border: 'rgba(245,158,11,0.35)' },
  promote:{ bg: 'rgba(245,158,11,0.15)', color: '#F59E0B', border: 'rgba(245,158,11,0.35)' },
}

function shortUUID(id: string | null): string {
  if (!id) return '—'
  return id.slice(0, 8) + '…'
}

function formatDateTime(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
}

export default function AuditTab() {
  const isCompact = useIsMobile(1024)
  const [logs, setLogs]       = useState<AuditRow[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [offset, setOffset]   = useState<number>(0)
  const [hasMore, setHasMore] = useState<boolean>(true)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  async function fetchLogs(currentOffset: number, append: boolean) {
    setLoading(true)
    const { data } = await (supabase as any)
      .from('audit_logs')
      .select('id, actor_id, action, entity, entity_id, meta, created_at')
      .order('created_at', { ascending: false })
      .range(currentOffset, currentOffset + 99)
    const rows = (data as AuditRow[]) ?? []
    setHasMore(rows.length === 100)
    setLogs(prev => append ? [...prev, ...rows] : rows)
    setLoading(false)
  }

  useEffect(() => { fetchLogs(0, false) }, [])

  function loadMore() {
    const next = offset + 100
    setOffset(next)
    fetchLogs(next, true)
  }

  function toggleMeta(id: string) {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontFamily: '"Syne", system-ui, sans-serif', fontSize: 22, color: '#F8F8FF', margin: '0 0 4px', fontWeight: 700 }}>
          Logs
        </h2>
        <p style={{ fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 13, color: '#9CA3AF', margin: 0 }}>
          {logs.length} registros carregados
        </p>
      </div>

      {loading && logs.length === 0 ? (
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
      ) : logs.length === 0 ? (
        <div style={{
          background: '#12121A',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 16,
          padding: 60,
          textAlign: 'center',
        }}>
          <p style={{ fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 15, color: '#6B7280', margin: 0 }}>
            Nenhum registro de auditoria ainda.
          </p>
        </div>
      ) : isCompact ? (
        <>
          <div style={{ display: 'grid', gap: 12, marginBottom: 20 }}>
            {logs.map(log => {
              const actionColor = ACTION_COLORS[log.action?.toLowerCase()] ?? ACTION_COLORS.update
              return (
                <div key={log.id} style={{ background: '#12121A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
                    <div>
                      <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#6B7280' }}>{formatDateTime(log.created_at)}</div>
                      <div style={{ fontSize: 14, color: '#F8F8FF', fontWeight: 600, marginTop: 4 }}>{log.entity}</div>
                      {log.entity_id && <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 11, color: '#6B7280', marginTop: 2 }}>{shortUUID(log.entity_id)}</div>}
                    </div>
                    <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 999, fontSize: 11, fontFamily: '"DM Mono", monospace', fontWeight: 600, background: actionColor.bg, color: actionColor.color, border: `1px solid ${actionColor.border}`, textTransform: 'uppercase' }}>
                      {log.action}
                    </span>
                  </div>

                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 10, padding: '9px 10px', marginBottom: 10 }}>
                    <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 4 }}>Actor ID</div>
                    <div style={{ fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#9CA3AF' }}>{shortUUID(log.actor_id)}</div>
                  </div>

                  {log.meta ? (
                    <div>
                      <button
                        onClick={() => toggleMeta(log.id)}
                        style={{
                          background: 'rgba(255,255,255,0.05)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: 8,
                          color: '#9CA3AF',
                          fontFamily: '"DM Mono", monospace',
                          fontSize: 11,
                          padding: '6px 10px',
                          cursor: 'pointer',
                        }}
                      >
                        {expanded[log.id] ? 'fechar JSON' : 'ver JSON'}
                      </button>
                      {expanded[log.id] && (
                        <pre style={{
                          marginTop: 8,
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid rgba(255,255,255,0.06)',
                          borderRadius: 8,
                          padding: '10px 12px',
                          fontFamily: '"DM Mono", monospace',
                          fontSize: 11,
                          color: '#9CA3AF',
                          overflow: 'auto',
                          maxHeight: 200,
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-all',
                        }}>
                          {JSON.stringify(log.meta, null, 2)}
                        </pre>
                      )}
                    </div>
                  ) : (
                    <span style={{ color: '#6B7280', fontFamily: '"DM Mono", monospace', fontSize: 12 }}>—</span>
                  )}
                </div>
              )
            })}
          </div>

          {hasMore && (
            <div style={{ textAlign: 'center' }}>
              <button
                onClick={loadMore}
                disabled={loading}
                style={{
                  padding: '10px 28px',
                  background: 'rgba(124,58,237,0.15)',
                  border: '1px solid rgba(124,58,237,0.4)',
                  borderRadius: 10,
                  color: '#7C3AED',
                  fontFamily: '"Outfit", system-ui, sans-serif',
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.5 : 1,
                }}
              >
                {loading ? 'Carregando...' : 'Carregar mais'}
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="table-scroll" style={{
            background: '#12121A',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 16,
            overflow: 'hidden',
            marginBottom: 20,
          }}>
            <table style={{ width: '100%', minWidth: isCompact ? 860 : '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {['Data/Hora', 'Ação', 'Entidade', 'Actor ID', 'Meta'].map(h => (
                    <th key={h} style={{
                      padding: '12px 16px',
                      textAlign: 'left',
                      fontFamily: '"Outfit", system-ui, sans-serif',
                      fontSize: 12,
                      color: '#9CA3AF',
                      textTransform: 'uppercase',
                      letterSpacing: 1,
                      fontWeight: 600,
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map((log, i) => {
                  const actionColor = ACTION_COLORS[log.action?.toLowerCase()] ?? ACTION_COLORS['update']
                  return (
                    <tr key={log.id} style={{
                      borderBottom: i < logs.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                      verticalAlign: 'top',
                    }}>
                      <td style={{ padding: '12px 16px', fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#6B7280', whiteSpace: 'nowrap' }}>
                        {formatDateTime(log.created_at)}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '2px 10px',
                          borderRadius: 6,
                          fontSize: 12,
                          fontFamily: '"DM Mono", monospace',
                          fontWeight: 600,
                          background: actionColor.bg,
                          color: actionColor.color,
                          border: `1px solid ${actionColor.border}`,
                          textTransform: 'uppercase',
                          letterSpacing: 0.5,
                        }}>
                          {log.action}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', fontFamily: '"Outfit", system-ui, sans-serif', fontSize: 13, color: '#F8F8FF' }}>
                        {log.entity}
                        {log.entity_id && (
                          <span style={{ display: 'block', fontFamily: '"DM Mono", monospace', fontSize: 11, color: '#6B7280', marginTop: 2 }}>
                            {shortUUID(log.entity_id)}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', fontFamily: '"DM Mono", monospace', fontSize: 12, color: '#9CA3AF' }}>
                        {shortUUID(log.actor_id)}
                      </td>
                      <td style={{ padding: '12px 16px', maxWidth: 240 }}>
                        {log.meta ? (
                          <div>
                            <button
                              onClick={() => toggleMeta(log.id)}
                              style={{
                                background: 'rgba(255,255,255,0.05)',
                                border: '1px solid rgba(255,255,255,0.1)',
                                borderRadius: 6,
                                color: '#9CA3AF',
                                fontFamily: '"DM Mono", monospace',
                                fontSize: 11,
                                padding: '2px 8px',
                                cursor: 'pointer',
                              }}
                            >
                              {expanded[log.id] ? 'fechar' : 'ver JSON'}
                            </button>
                            {expanded[log.id] && (
                              <pre style={{
                                marginTop: 8,
                                background: 'rgba(0,0,0,0.3)',
                                border: '1px solid rgba(255,255,255,0.06)',
                                borderRadius: 6,
                                padding: '8px 10px',
                                fontFamily: '"DM Mono", monospace',
                                fontSize: 11,
                                color: '#9CA3AF',
                                overflow: 'auto',
                                maxHeight: 160,
                                whiteSpace: 'pre-wrap',
                                wordBreak: 'break-all',
                              }}>
                                {JSON.stringify(log.meta, null, 2)}
                              </pre>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: '#6B7280', fontFamily: '"DM Mono", monospace', fontSize: 12 }}>—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {hasMore && (
            <div style={{ textAlign: 'center' }}>
              <button
                onClick={loadMore}
                disabled={loading}
                style={{
                  padding: '10px 28px',
                  background: 'rgba(124,58,237,0.15)',
                  border: '1px solid rgba(124,58,237,0.4)',
                  borderRadius: 10,
                  color: '#7C3AED',
                  fontFamily: '"Outfit", system-ui, sans-serif',
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.5 : 1,
                }}
              >
                {loading ? 'Carregando...' : 'Carregar mais'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
