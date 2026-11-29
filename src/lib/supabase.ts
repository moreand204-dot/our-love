import { createClient } from '@supabase/supabase-js'
const env = import.meta.env as Record<string, string | undefined>
const url = env.VITE_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL
const key = env.VITE_SUPABASE_ANON_KEY ?? env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export const configured = Boolean(url && key)
export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing', { auth: { persistSession: true, autoRefreshToken: true } })
export type Profile = { id: string; role: 'owner'|'partner'; display_name: string; bio: string; words_for_you: string; avatar_path: string|null; can_manage_sections: boolean; can_edit_theme: boolean; can_manage_songs: boolean }
