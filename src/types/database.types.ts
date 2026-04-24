// Tipos gerados manualmente — substitua pelo output de: supabase gen types typescript
// Após configurar o Supabase externo, execute:
//   npx supabase gen types typescript --project-id [seu-projeto] > src/types/database.types.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string | null
          email: string | null
          plan: 'started' | 'pro' | 'plus'
          xp_total: number
          level: number
          streak_current: number
          streak_max: number
          streak_freeze_count: number
          last_activity_date: string | null
          onboarding_done: boolean
          created_at: string
          updated_at: string
          subscription_status: 'free' | 'active' | 'expired' | 'cancelled' | null
          subscription_plan: 'monthly' | 'annual' | null
          subscription_expires_at: string | null
          subscription_started_at: string | null
          cakto_customer_id: string | null
          cakto_subscription_id: string | null
          cakto_last_offer_id: string | null
        }
        Insert: {
          id: string
          display_name?: string | null
          email?: string | null
          plan?: 'started' | 'pro' | 'plus'
          xp_total?: number
          level?: number
          streak_current?: number
          streak_max?: number
          streak_freeze_count?: number
          last_activity_date?: string | null
          onboarding_done?: boolean
          subscription_status?: 'free' | 'active' | 'expired' | 'cancelled' | null
          subscription_plan?: 'monthly' | 'annual' | null
          subscription_expires_at?: string | null
          subscription_started_at?: string | null
          cakto_customer_id?: string | null
          cakto_subscription_id?: string | null
          cakto_last_offer_id?: string | null
        }
        Update: {
          display_name?: string | null
          plan?: 'started' | 'pro' | 'plus'
          xp_total?: number
          level?: number
          streak_current?: number
          streak_max?: number
          streak_freeze_count?: number
          last_activity_date?: string | null
          onboarding_done?: boolean
          updated_at?: string
          subscription_status?: 'free' | 'active' | 'expired' | 'cancelled' | null
          subscription_plan?: 'monthly' | 'annual' | null
          subscription_expires_at?: string | null
          subscription_started_at?: string | null
          cakto_customer_id?: string | null
          cakto_subscription_id?: string | null
          cakto_last_offer_id?: string | null
        }
      }
      user_roles: {
        Row: { user_id: string; role: 'user' | 'admin' }
        Insert: { user_id: string; role: 'user' | 'admin' }
        Update: { role?: 'user' | 'admin' }
      }
      entitlements: {
        Row: {
          id: string
          user_id: string | null
          email: string
          provider: 'cakto' | 'hotmart' | 'kiwify' | 'ticto' | 'stripe' | 'manual'
          external_order_id: string
          plan_id: string | null
          status: 'active' | 'inactive' | 'refunded' | 'chargeback' | 'expired'
          starts_at: string | null
          ends_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id?: string | null
          email: string
          provider: 'cakto' | 'hotmart' | 'kiwify' | 'ticto' | 'stripe' | 'manual'
          external_order_id: string
          plan_id?: string | null
          status?: 'active' | 'inactive' | 'refunded' | 'chargeback' | 'expired'
          starts_at?: string | null
          ends_at?: string | null
        }
        Update: {
          user_id?: string | null
          status?: 'active' | 'inactive' | 'refunded' | 'chargeback' | 'expired'
          ends_at?: string | null
          updated_at?: string
        }
      }
      modules: {
        Row: {
          id: string
          title: string
          description: string | null
          phase: number
          order_index: number
          system: 'trachtenberg' | 'vedic' | 'mixed' | 'foundations'
          technique: string | null
          is_free: boolean
          is_published: boolean
          xp_reward: number
          icon_url: string | null
          prerequisites: string[] | null
          created_at: string
          updated_at: string
        }
        Insert: {
          title: string
          description?: string | null
          phase: number
          order_index: number
          system: 'trachtenberg' | 'vedic' | 'mixed' | 'foundations'
          technique?: string | null
          is_free?: boolean
          is_published?: boolean
          xp_reward?: number
          icon_url?: string | null
          prerequisites?: string[] | null
        }
        Update: {
          title?: string
          description?: string | null
          phase?: number
          order_index?: number
          is_free?: boolean
          is_published?: boolean
          xp_reward?: number
          updated_at?: string
        }
      }
      lessons: {
        Row: {
          id: string
          module_id: string
          title: string
          stage: 1 | 2 | 3 | 4 | 5
          order_index: number
          estimated_min: number
          xp_reward: number
          config: Json | null
          is_published: boolean
          created_at: string
        }
        Insert: {
          module_id: string
          title: string
          stage: 1 | 2 | 3 | 4 | 5
          order_index: number
          estimated_min?: number
          xp_reward?: number
          config?: Json | null
          is_published?: boolean
        }
        Update: {
          title?: string
          stage?: 1 | 2 | 3 | 4 | 5
          order_index?: number
          estimated_min?: number
          xp_reward?: number
          config?: Json | null
          is_published?: boolean
        }
      }
      exercises: {
        Row: {
          id: string
          lesson_id: string
          type: 'step_by_step' | 'fill_step' | 'full_answer' | 'technique_pick' | 'speed'
          technique: string
          difficulty: number
          config: Json
          order_index: number
          created_at: string
        }
        Insert: {
          lesson_id: string
          type: 'step_by_step' | 'fill_step' | 'full_answer' | 'technique_pick' | 'speed'
          technique: string
          difficulty?: number
          config: Json
          order_index: number
        }
        Update: {
          type?: 'step_by_step' | 'fill_step' | 'full_answer' | 'technique_pick' | 'speed'
          difficulty?: number
          config?: Json
          order_index?: number
        }
      }
      user_progress: {
        Row: {
          id: string
          user_id: string
          module_id: string | null
          lesson_id: string | null
          status: 'locked' | 'available' | 'in_progress' | 'completed' | 'mastered'
          accuracy: number
          best_time: number | null
          attempts: number
          sessions_count: number
          last_session_at: string | null
          completed_at: string | null
          updated_at: string
        }
        Insert: {
          user_id: string
          module_id?: string | null
          lesson_id?: string | null
          status?: 'locked' | 'available' | 'in_progress' | 'completed' | 'mastered'
          accuracy?: number
          best_time?: number | null
          attempts?: number
          sessions_count?: number
        }
        Update: {
          status?: 'locked' | 'available' | 'in_progress' | 'completed' | 'mastered'
          accuracy?: number
          best_time?: number | null
          attempts?: number
          sessions_count?: number
          last_session_at?: string | null
          completed_at?: string | null
          updated_at?: string
        }
      }
      mastery_checks: {
        Row: {
          id: string
          user_id: string
          module_id: string
          check_date: string
          accuracy: number | null
          avg_time_ms: number | null
          is_mixed_session: boolean
          passed: boolean
          created_at: string
        }
        Insert: {
          user_id: string
          module_id: string
          check_date: string
          accuracy?: number | null
          avg_time_ms?: number | null
          is_mixed_session?: boolean
          passed?: boolean
        }
        Update: { passed?: boolean }
      }
      spaced_repetition: {
        Row: {
          id: string
          user_id: string
          module_id: string
          interval_days: number
          ease_factor: number
          repetitions: number
          next_review_at: string
          last_accuracy: number | null
          updated_at: string
        }
        Insert: {
          user_id: string
          module_id: string
          interval_days?: number
          ease_factor?: number
          repetitions?: number
          next_review_at: string
          last_accuracy?: number | null
        }
        Update: {
          interval_days?: number
          ease_factor?: number
          repetitions?: number
          next_review_at?: string
          last_accuracy?: number | null
          updated_at?: string
        }
      }
      xp_transactions: {
        Row: {
          id: string
          user_id: string
          amount: number
          reason: 'lesson_complete' | 'module_complete' | 'streak_daily' | 'speed_challenge' | 'speed_personal_best' | 'perfect_score' | 'review_complete' | 'achievement_unlock' | 'technique_pick_correct'
          reference_id: string | null
          created_at: string
        }
        Insert: {
          user_id: string
          amount: number
          reason: 'lesson_complete' | 'module_complete' | 'streak_daily' | 'speed_challenge' | 'speed_personal_best' | 'perfect_score' | 'review_complete' | 'achievement_unlock' | 'technique_pick_correct'
          reference_id?: string | null
        }
        Update: never
      }
      achievements: {
        Row: {
          id: string
          title: string
          description: string
          icon_url: string | null
          category: 'streak' | 'xp' | 'speed' | 'accuracy' | 'completion' | 'special' | 'technique'
          rule_type: string
          rule_value: number
          xp_reward: number
          is_active: boolean
          created_at: string
        }
        Insert: {
          title: string
          description: string
          icon_url?: string | null
          category: 'streak' | 'xp' | 'speed' | 'accuracy' | 'completion' | 'special' | 'technique'
          rule_type: string
          rule_value: number
          xp_reward?: number
          is_active?: boolean
        }
        Update: {
          title?: string
          description?: string
          is_active?: boolean
        }
      }
      user_achievements: {
        Row: { user_id: string; achievement_id: string; unlocked_at: string }
        Insert: { user_id: string; achievement_id: string }
        Update: never
      }
      audit_logs: {
        Row: {
          id: string
          actor_id: string | null
          action: string
          entity: string
          entity_id: string | null
          meta: Json | null
          created_at: string
        }
        Insert: {
          actor_id?: string | null
          action: string
          entity: string
          entity_id?: string | null
          meta?: Json | null
        }
        Update: never
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
