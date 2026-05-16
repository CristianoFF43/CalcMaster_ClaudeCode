import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import { AuthProvider } from '@/contexts/AuthContext'
import ProtectedRoute from '@/components/layout/ProtectedRoute'

// Landing
import LandingPage from '@/pages/landing/LandingPage'

// Legal
import TermsPage   from '@/pages/legal/TermsPage'
import PrivacyPage from '@/pages/legal/PrivacyPage'

// Auth
import MagicLinkPage      from '@/pages/auth/MagicLinkPage'
import AuthCallback       from '@/pages/auth/AuthCallback'
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage'
import ResetPasswordPage  from '@/pages/auth/ResetPasswordPage'

// Pages — ETAPA 6
import Dashboard        from '@/pages/dashboard/Dashboard'
import SkillTree        from '@/pages/skill-tree/SkillTreePage'
import LessonPage       from '@/pages/lesson/LessonPage'
import ChallengePage    from '@/pages/challenge/ChallengePage'
import ReviewPage       from '@/pages/review/ReviewPage'
import AchievementsPage from '@/pages/achievements/AchievementsPage'
import ProfilePage      from '@/pages/profile/ProfilePage'
import PaywallPage      from '@/pages/paywall/PaywallPage'
import AdminPage        from '@/pages/admin/AdminPage'
import PhaseQuizPage   from '@/pages/phase-quiz/PhaseQuizPage'
import RankingPage     from '@/pages/ranking/RankingPage'

export default function App() {
  return (
    <>
    <AuthProvider>
    <BrowserRouter>
      <Routes>
        {/* Público */}
        <Route path="/login"               element={<MagicLinkPage />} />
        <Route path="/auth/callback"       element={<AuthCallback />} />
        <Route path="/forgot-password"     element={<ForgotPasswordPage />} />
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />

        {/* Free + Premium */}
        <Route path="/dashboard"    element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/skill-tree"   element={<ProtectedRoute><SkillTree /></ProtectedRoute>} />
        <Route path="/achievements" element={<ProtectedRoute><AchievementsPage /></ProtectedRoute>} />
        <Route path="/ranking"      element={<ProtectedRoute><RankingPage /></ProtectedRoute>} />
        <Route path="/profile"      element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/upgrade"      element={<ProtectedRoute><PaywallPage /></ProtectedRoute>} />

        {/* Lições — verificação de acesso dentro do componente (free/premium por módulo) */}
        <Route path="/lesson/:moduleId/:lessonId" element={<ProtectedRoute><LessonPage /></ProtectedRoute>} />
        <Route path="/challenge/:moduleId"        element={<ProtectedRoute><ChallengePage /></ProtectedRoute>} />
        <Route path="/review"                     element={<ProtectedRoute><ReviewPage /></ProtectedRoute>} />
        <Route path="/phase-quiz/:phase"          element={<ProtectedRoute><PhaseQuizPage /></ProtectedRoute>} />

        {/* Admin — requer role admin */}
        <Route path="/admin/*" element={<ProtectedRoute requireAdmin><AdminPage /></ProtectedRoute>} />

        {/* Legal — públicas (abertas em nova aba pelo footer) */}
        <Route path="/termos"       element={<TermsPage />} />
        <Route path="/privacidade"  element={<PrivacyPage />} />

        {/* Landing & Redirects */}
        <Route path="/"  element={<LandingPage />} />
        <Route path="*"  element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </AuthProvider>
    <Analytics />
    </>
  )
}
