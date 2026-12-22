import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase'
import { saveProfileStickers } from '../lib/stickerSync'
import { saveProfilePhotos } from '../lib/avatars'

const AuthContext = createContext(null)

/**
 * Tracks the logged-in Supabase user and their public.profiles row.
 * Uses getSession() on page load and onAuthStateChange() for live updates.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loadedProfileFor, setLoadedProfileFor] = useState(null)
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
        setLoadedProfileFor(null)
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
    ;(async () => {
      try {
        let res = await supabase
          .from('profiles')
          .select('id, display_name, stickers, note, paused, avatar_url, photos, created_at')
          .eq('id', userId)
          .maybeSingle()

        // Graceful fallback if migration 004 (avatar_url, photos) has not been run yet.
        if (res.error && /avatar_url|photos|42703/i.test(res.error.message || '')) {
          res = await supabase
            .from('profiles')
            .select('id, display_name, stickers, note, paused, created_at')
            .eq('id', userId)
            .maybeSingle()
        }

        if (!isMounted) return
        if (res.error) {
          console.error('Could not load profile:', res.error.message)
        } else {
          setProfile(res.data ?? null)
        }
      } catch (err) {
        if (!isMounted) return
        console.error('Could not load profile:', err?.message || err)
      } finally {
        if (isMounted) setLoadedProfileFor(userId)
      }
    })()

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

  // Save sticker board answers (with importance levels) and fridge note to Supabase.
  const saveStickers = useCallback(
    async ({ lifestyle, importance, note }) => {
      const result = await saveProfileStickers({
        userId: session?.user?.id,
        lifestyle,
        importance,
        note,
      })
      if (!result.error && result.data) {
        setProfile(result.data)
      }
      return result
    },
    [session?.user?.id]
  )

  // Save avatar_url and photos array to Supabase public.profiles.
  const updateProfilePhotos = useCallback(
    async (photos) => {
      const result = await saveProfilePhotos({
        userId: session?.user?.id,
        photos,
      })
      if (!result.error && result.data) {
        setProfile(result.data)
      }
      return result
    },
    [session?.user?.id]
  )

  const user = session?.user ?? null
  const profileLoading = Boolean(
    isSupabaseConfigured && user?.id && loadedProfileFor !== user.id
  )
  const displayName =
    profile?.display_name || user?.user_metadata?.display_name || user?.email || ''
  const avatarUrl = profile?.avatar_url || null

  const value = {
    session,
    user,
    profile,
    profileLoading,
    displayName,
    avatarUrl,
    authLoading,
    configError: supabaseConfigError,
    signUp,
    signIn,
    signOut,
    saveStickers,
    updateProfilePhotos,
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
