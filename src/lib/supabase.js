import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

function getConfigError() {
  const missing = []
  if (!supabaseUrl) missing.push('VITE_SUPABASE_URL')
  if (!supabaseAnonKey) missing.push('VITE_SUPABASE_ANON_KEY')
  if (missing.length > 0) {
    return `Missing Supabase environment variable(s): ${missing.join(', ')}. Configure them in your .env file (local) or Vercel Project Settings (production) and redeploy.`
  }
  try {
    const parsed = new URL(supabaseUrl)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return 'VITE_SUPABASE_URL must start with https:// or http://.'
    }
  } catch {
    return 'VITE_SUPABASE_URL is not a valid URL.'
  }
  return null
}

export const supabaseConfigError = getConfigError()
export const isSupabaseConfigured = supabaseConfigError === null

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null
