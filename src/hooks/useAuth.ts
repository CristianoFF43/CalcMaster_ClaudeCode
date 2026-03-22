// Re-exporta do AuthContext para manter compatibilidade com todos os imports existentes.
// O estado de auth agora é um singleton gerenciado pelo AuthProvider em App.tsx.
export { useAuth, AuthProvider } from '@/contexts/AuthContext'
export type { AuthState, AuthContextValue, Plan } from '@/contexts/AuthContext'
