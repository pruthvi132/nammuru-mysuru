import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_PUBLISHABLE_KEY

/** Browser client (publishable key — safe to ship; row-level security does the guarding). Null if not configured. */
export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        // sign-in is by emailed code (src/lib/otp.ts) or, while Supabase sends its default email (no custom SMTP,
        // so the template can't show the code), by the email's sign-in link: opened on any device, it signs that browser in
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' },
      })
    : null

export type ProfileRow = {
  id: string
  name: string
  role: string
  company: string | null
  location: string
  building: string | null
  previously: string | null
  open_to_work: boolean
  skills: string[]
  portfolio: string | null
  linkedin: string | null
  x: string | null
  character: string
  spot: string
  status: 'pending' | 'approved' | 'hidden' | 'rejected'
  /** Their status above the nameplate (Phase 5F-B; supabase/migrations/20261007000000_status.sql). */
  note_text?: string | null
  note_emoji?: string | null
  note_expires_at?: string | null
  /** Nammuru Mysuru (supabase/migrations/20261206150000_nammuru.sql) */
  college?: string | null
  work?: unknown
  created_at: string
}
