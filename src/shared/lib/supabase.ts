import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY')
}

// PKCE puts the magic-link code in ?code=, which does not clash with HashRouter's #/ routes.
export const supabase = createClient<Database>(url, anonKey, {
  auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true },
})
