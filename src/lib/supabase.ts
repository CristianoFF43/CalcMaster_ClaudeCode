import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'

// supabase-js v2.39+ requires Relationships: GenericRelationship[] on every table.
// We inject it here so database.types.ts stays clean and hand-editable.
type WithRelationships<T extends Record<string, { Row: object; Insert: object; Update: object }>> = {
  [K in keyof T]: T[K] & { Relationships: never[] }
}

type CompatDatabase = {
  public: {
    Tables:    WithRelationships<Database['public']['Tables']>
    Views:     Record<string, never>
    Functions: Record<string, never>
  }
}

const supabaseUrl    = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Variáveis de ambiente VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY são obrigatórias. ' +
    'Copie .env.example para .env.local e preencha com seus valores do Supabase externo.'
  )
}

export const supabase = createClient<CompatDatabase>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    // detectSessionInUrl: true — Supabase consome tokens do hash/query automaticamente
    // ao montar o app. Necessário para magic link e recovery funcionarem cross-device.
    detectSessionInUrl: true,
    // flowType: 'implicit' — tokens vêm direto no hash (#access_token=...).
    // PKCE quebra cross-browser pois exige code_verifier no localStorage do
    // mesmo navegador que originou o pedido. Implicit é compatível com
    // qualquer device em que o usuário abrir o e-mail.
    flowType: 'implicit',
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
  },
})

export type { Database }
