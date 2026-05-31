// ============================================================
// CalcMaster — LessonPage
// Wrapper de rota para o LessonFlow
// Acessa moduleId e lessonId da URL, verifica acesso (free/premium)
// ============================================================

import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useStreak } from '@/hooks/useStreak'
import { completeLessonProgress } from '@/lib/gamification'
import { supabase } from '@/lib/supabase'
import { CURRICULUM } from '@/constants/curriculum'
import type { Technique } from '@/types/exercise.types'
import AppShell from '@/components/layout/AppShell'
import LessonFlow from '@/components/lesson/LessonFlow'
import { useIsMobile } from '@/hooks/useIsMobile'
import { getRequiredPlanForTechnique, hasPlanAccess } from '@/lib/plan-access'

export default function LessonPage() {
  const { moduleId, lessonId } = useParams<{ moduleId: string; lessonId: string }>()
  const { user, plan, isAdmin } = useAuth()
  const streak = useStreak(user?.id)
  const navigate = useNavigate()
  const isMobile = useIsMobile()

  if (!moduleId || !lessonId || !user) {
    return (
      <AppShell>
        <div style={styles.error}>Lição não encontrada.</div>
      </AppShell>
    )
  }

  // Busca módulo pelo technique (string na URL), não por índice numérico
  const module = CURRICULUM.find(m => m.technique === moduleId)

  if (!module) {
    return (
      <AppShell>
        <div style={styles.error}>Módulo não encontrado: "{moduleId}"</div>
      </AppShell>
    )
  }

  const lessonIndex = parseInt(lessonId, 10)
  if (Number.isNaN(lessonIndex) || lessonIndex < 0 || lessonIndex >= module.stageCount) {
    return (
      <AppShell>
        <div style={styles.error}>Lição inválida para este módulo.</div>
      </AppShell>
    )
  }

  // Access check por tier: started <= pro <= plus (admin sempre livre)
  const requiredPlan = getRequiredPlanForTechnique(module.technique)
  if (!isAdmin && !hasPlanAccess(plan, requiredPlan)) {
    navigate('/upgrade')
    return null
  }

  const multiplierMap: Record<string, number> = {
    x11: 11, x12: 12, x6: 6, x7: 7,
    x5: 5, x9: 9, x8: 8, x4: 4, x3: 3,
  }
  const operandB = multiplierMap[module.technique] ?? 0

  const handleComplete = async ({ accuracy }: { totalXP: number; accuracy: number }) => {
    if (!user) return

    // Busca UUID do módulo por técnica.
    // Evita maybeSingle pois alguns bancos podem ter duplicatas de seed por technique.
    const { data: moduleRows, error: moduleErr } = await (supabase as any)
      .from('modules')
      .select('id, is_published, phase, order_index')
      .eq('technique', module.technique)
      .order('is_published', { ascending: false })
      .order('phase', { ascending: true })
      .order('order_index', { ascending: true })
      .limit(1)

    if (moduleErr) {
      console.error('[LessonPage] Erro ao buscar módulo no banco:', moduleErr)
      alert('Não foi possível salvar seu progresso agora. Verifique a conexão e tente novamente.')
      return
    }

    const dbModule = (moduleRows as Array<{ id: string }> | null)?.[0] ?? null

    if (!dbModule?.id) {
      // Módulo não encontrado no banco — não salva progresso com UUID inválido
      console.error('[LessonPage] UUID do módulo não encontrado para técnica:', module.technique)
      alert('Não foi possível salvar seu progresso agora. Tente novamente em instantes.')
      return
    }

    const lessonIdStr = `${module.technique}_lesson_${lessonIndex}`
    const result = await completeLessonProgress(user.id, lessonIdStr, dbModule.id, accuracy, undefined, module.stageCount)
    if (result.error) {
      console.error('[LessonPage] Falha ao salvar progresso:', result.error)
      alert('Seu progresso não foi salvo desta vez. Tente novamente.')
      return
    }

    navigate('/skill-tree')
  }

  return (
    <AppShell>
      <div style={styles.root}>
        {/* Header */}
        <div style={{ ...styles.header, padding: isMobile ? '14px 12px' : '20px 32px', gap: isMobile ? 10 : 16 }}>
          <button onClick={() => navigate(-1)} style={styles.backBtn}>
            ← Voltar
          </button>
          <div style={styles.headerInfo}>
            <span style={{ ...styles.moduleTitle, fontSize: isMobile ? 16 : 17 }}>{module.title}</span>
            <span style={{ ...styles.lessonLabel, fontSize: isMobile ? 13 : 12 }}>
              Lição {lessonIndex + 1} de {module.stageCount}
            </span>
          </div>
          <div style={{ ...styles.xpReward, fontSize: isMobile ? 14 : 13 }}>+{module.xpReward} XP</div>
        </div>

        <LessonFlow
          moduleId={moduleId}
          lessonId={lessonId}
          technique={module.technique as Technique}
          multiplier={operandB}
          stageCount={module.stageCount}
          isFreeLesson={module.isFree}
          userId={user.id}
          streakMultiplier={streak.multiplier}
          onComplete={handleComplete}
        />
      </div>
    </AppShell>
  )
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: '100dvh',
    background: '#0A0A0F',
    color: '#F8F8FF',
    fontFamily: '"Outfit", system-ui, sans-serif',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: '20px 32px',
    borderBottom: '1px solid rgba(255,255,255,0.06)',
    background: '#0D0D16',
    flexShrink: 0,
  },
  backBtn: {
    background: 'none',
    border: 'none',
    color: '#9CA3AF',
    fontSize: 15,
    cursor: 'pointer',
    fontFamily: 'inherit',
    padding: '4px 0',
    transition: 'color 0.15s',
  },
  headerInfo: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  moduleTitle: {
    fontFamily: '"Syne", system-ui, sans-serif',
    fontSize: 17,
    fontWeight: 700,
    color: '#F8F8FF',
  },
  lessonLabel: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 12,
    color: '#9CA3AF',
  },
  xpReward: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 13,
    color: '#7C3AED',
    background: 'rgba(124,58,237,0.1)',
    border: '1px solid rgba(124,58,237,0.2)',
    borderRadius: 6,
    padding: '4px 10px',
  },
  error: {
    padding: 32,
    color: '#EF4444',
    fontFamily: '"Outfit", system-ui, sans-serif',
  },
}
