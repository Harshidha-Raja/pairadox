import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

/**
 * Tracks the logged-in Supabase user across the entire app.
 * Uses getSession() on page load and onAuthStateChange() for live updates.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    // 1. Check if the user already has a saved session when the app opens.
    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) return
      if (error) {
        console.error('Could not load session:', error.message)
      }
      setSession(data?.session ?? null)
      setAuthLoading(false)
    })

    // 2. Listen for login, logout, and token refresh events.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return
      setSession(nextSession)
      setAuthLoading(false)
    })

    // 3. Clean up the listener when the component unmounts.
    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Create a new account and save display_name in Supabase user metadata.
  async function signUp({ displayName, email, password }) {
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
    return supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
  }

  // Sign out the current user and clear the session.
  async function signOut() {
    return supabase.auth.signOut()
  }

  const user = session?.user ?? null
  const displayName = user?.user_metadata?.display_name || user?.email || ''

  const value = {
    session,
    user,
    displayName,
    authLoading,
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
