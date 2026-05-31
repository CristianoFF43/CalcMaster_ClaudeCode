// ============================================================
// CalcMaster — Legal Layout (Termos / Privacidade)
// ============================================================

import { useNavigate } from 'react-router-dom'
import { useIsMobile } from '@/hooks/useIsMobile'

type Props = {
  title: string
  updatedAt: string
  children: React.ReactNode
}

export default function LegalLayout({ title, updatedAt, children }: Props) {
  const navigate = useNavigate()
  const isMobile = useIsMobile()

  return (
    <div style={styles.root}>
      <header style={styles.header}>
        <div
          style={{ ...styles.headerInner, padding: isMobile ? '16px 20px' : '20px 48px' }}
        >
          <div
            onClick={() => navigate('/')}
            style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
          >
            <img
              src="/logo-calcmaster.png"
              alt="CalcMaster"
              style={{ width: isMobile ? 92 : 108 }}
            />
          </div>
          <button style={styles.backBtn} onClick={() => window.close()}>
            Fechar
          </button>
        </div>
      </header>

      <main
        style={{
          ...styles.main,
          padding: isMobile ? '32px 20px 64px' : '56px 48px 80px',
        }}
      >
        <div style={styles.container}>
          <p style={styles.eyebrow}>Documento Oficial</p>
          <h1 style={{ ...styles.title, fontSize: isMobile ? 32 : 44 }}>{title}</h1>
          <p style={styles.updatedAt}>Última atualização: {updatedAt}</p>

          <div style={styles.content}>{children}</div>

          <div style={styles.footerNote}>
            <p style={{ margin: 0, color: '#9CA3AF', fontSize: 14 }}>
              Dúvidas? Fale com a gente em{' '}
              <a href="mailto:mentematematicaa@gmail.com" style={styles.link}>
                mentematematicaa@gmail.com
              </a>
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: '100dvh',
    background: '#0A0A0F',
    color: '#F8F8FF',
    fontFamily: '"Outfit", system-ui, sans-serif',
  },
  header: {
    position: 'sticky',
    top: 0,
    zIndex: 10,
    background: 'rgba(10,10,15,0.92)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid rgba(124,58,237,0.18)',
  },
  headerInner: {
    maxWidth: 1100,
    margin: '0 auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    background: 'transparent',
    color: '#C7BFFF',
    border: '1px solid rgba(124,58,237,0.4)',
    padding: '8px 16px',
    borderRadius: 999,
    fontSize: 14,
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
  main: { display: 'block' },
  container: { maxWidth: 820, margin: '0 auto' },
  eyebrow: {
    color: '#A78BFA',
    textTransform: 'uppercase',
    letterSpacing: 2,
    fontSize: 12,
    fontWeight: 600,
    margin: 0,
  },
  title: {
    margin: '8px 0 6px',
    fontWeight: 700,
    background: 'linear-gradient(90deg, #F8F8FF 0%, #C7BFFF 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    lineHeight: 1.1,
  },
  updatedAt: { color: '#9CA3AF', fontSize: 14, margin: '0 0 32px' },
  content: {
    color: '#E5E7EB',
    fontSize: 16,
    lineHeight: 1.75,
  },
  footerNote: {
    marginTop: 48,
    paddingTop: 24,
    borderTop: '1px solid rgba(255,255,255,0.08)',
  },
  link: { color: '#A78BFA', textDecoration: 'none' },
}

export const legalStyles = {
  h2: {
    color: '#F8F8FF',
    fontSize: 22,
    fontWeight: 700,
    marginTop: 36,
    marginBottom: 12,
  } as React.CSSProperties,
  h3: {
    color: '#F8F8FF',
    fontSize: 17,
    fontWeight: 600,
    marginTop: 20,
    marginBottom: 8,
  } as React.CSSProperties,
  p: { margin: '0 0 14px' } as React.CSSProperties,
  ul: { margin: '0 0 14px', paddingLeft: 22 } as React.CSSProperties,
  li: { marginBottom: 6 } as React.CSSProperties,
  strong: { color: '#F8F8FF' } as React.CSSProperties,
}
