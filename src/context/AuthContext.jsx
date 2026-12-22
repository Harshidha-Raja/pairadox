import { createContext, useContext, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase'

const AuthContext = createContext(null)

/**
 * Tracks the logged-in Supabase user and their public.profiles row.
 * Uses getSession() on page load and onAuthStateChange() for live updates.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return
    }

    let isMounted = true

    // 1. Check if the user already has a saved session when the app opens.
    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) return
      if (error) {
        console.error('Could not load session:', error.message)
      }
      setSession(data?.session ?? null)
      setAuthLoading(false)
    }).catch((err) => {
      if (!isMounted) return
      console.error('Could not load session:', err?.message || err)
      setAuthLoading(false)
    })

    // 2. Listen for login, logout, and token refresh events.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return
      setSession(nextSession)
      if (!nextSession) {
        setProfile(null)
      }
      setAuthLoading(false)
    })

    // 3. Clean up the listener when the component unmounts.
    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Load the signed-in user's row from public.profiles when session changes.
  useEffect(() => {
    const userId = session?.user?.id
    if (!isSupabaseConfigured || !supabase || !userId) {
      return
    }

    let isMounted = true
    supabase
      .from('profiles')
      .select('id, display_name, stickers, note, paused, created_at')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!isMounted) return
        if (error) {
          console.error('Could not load profile:', error.message)
          return
        }
        setProfile(data ?? null)
      })

    return () => {
      isMounted = false
    }
  }, [session?.user?.id])

  // Create a new account and save display_name in Supabase user metadata.
  async function signUp({ displayName, email, password }) {
    if (!supabase) {
      return { data: null, error: new Error(supabaseConfigError) }
    }
    return supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          display_name: displayName.trim(),
        },
      },
    })
  }

  // Sign in an existing user with email and password.
  async function signIn({ email, password }) {
    if (!supabase) {
      return { data: null, error: new Error(supabaseConfigError) }
    }
    return supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
  }

  // Sign out the current user and clear the session.
  async function signOut() {
    if (!supabase) {
      return { error: new Error(supabaseConfigError) }
    }
    return supabase.auth.signOut()
  }

  const user = session?.user ?? null
  const displayName =
    profile?.display_name || user?.user_metadata?.display_name || user?.email || ''

  const value = {
    session,
    user,
    profile,
    displayName,
    authLoading,
    configError: supabaseConfigError,
    signUp,
    signIn,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
