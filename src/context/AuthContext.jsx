import { queryWithOptionalFields } from '../lib/profileDetails'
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
  const [reviewRequired, setReviewRequired] = useState(false)
  const [passwordRecovery, setPasswordRecovery] = useState(false)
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
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return
      setSession(nextSession)
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true)
      }
      if (!nextSession) {
        setProfile(null)
        setLoadedProfileFor(null)
        setPasswordRecovery(false)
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
        const res = await queryWithOptionalFields(columns => supabase
          .from('profiles').select(columns).eq('id', userId).maybeSingle())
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
    const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined
    return supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        ...(redirectTo ? { emailRedirectTo: redirectTo } : {}),
        data: {
          display_name: displayName.trim(),
        },
      },
    })
  }

  async function resendConfirmation(email) {
    if (!supabase) {
      return { data: null, error: new Error(supabaseConfigError) }
    }
    const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined
    return supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: redirectTo ? { emailRedirectTo: redirectTo } : undefined,
    })
  }

  async function requestPasswordReset(email) {
    if (!supabase) {
      return { data: null, error: new Error(supabaseConfigError) }
    }
    const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined
    return supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      redirectTo ? { redirectTo } : undefined
    )
  }

  async function updatePassword(newPassword) {
    if (!supabase) {
      return { data: null, error: new Error(supabaseConfigError) }
    }
    const result = await supabase.auth.updateUser({ password: newPassword })
    if (!result.error) setPasswordRecovery(false)
    return result
  }

  // Sign in an existing user with email and password.
  // Returning users go straight into the app; only new accounts see onboarding.
  async function signIn({ email, password }) {
    if (!supabase) {
      return { data: null, error: new Error(supabaseConfigError) }
    }
    return supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
  }

  async function saveDetails(details) {
    const id = session.user.id
    const fields = { id, display_name: details.name }
    const shared = {
      gender: details.gender === 'private' ? null : details.gender,
      languages: details.languages,
    }
    // Do not expose the private questionnaire, age or contact details in public.profiles.
    const save = () => supabase.from('profiles').upsert({ ...fields, ...shared }).select('id').single()
    let result = await save()
    while (['42703', 'PGRST204'].includes(result.error?.code)) {
      const key = Object.keys(shared).find(field => result.error.message?.includes(field))
      if (!key) break
      delete shared[key]
      result = await save()
    }
    if (result.error) throw result.error

    const { data, error } = await supabase.auth.updateUser({
      data: { display_name: details.name, pairadox_profile: details },
    })
    if (error || data?.user?.id !== id) throw error || new Error('Profile update failed')
    setSession(prev => prev?.user.id === id ? { ...prev, user: data.user } : prev)
    setProfile(prev => !prev || prev.id === id ? { ...prev, ...fields, ...shared } : prev)
    return Object.keys(shared).length === 2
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
        setProfile(prev => prev?.id === result.data.id ? { ...prev, ...result.data } : prev)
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
        setProfile(prev => prev?.id === result.data.id ? { ...prev, ...result.data } : prev)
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
    reviewRequired,
    finishReview: () => setReviewRequired(false),
    passwordRecovery,
    clearPasswordRecovery: () => setPasswordRecovery(false),
    saveDetails,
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
    resendConfirmation,
    requestPasswordReset,
    updatePassword,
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
