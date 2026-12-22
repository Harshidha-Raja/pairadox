import { useEffect, useRef } from 'react'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'

/**
 * Wraps a page so only logged-in Supabase users can view it.
 * While getSession() is still checking, shows a small loading message.
 * If no session exists, sends the user to the Login page.
 */
export function ProtectedRoute({ children }) {
  const { session, authLoading } = useAuth()
  const { navigate, showToast } = useApp()
  const redirectedRef = useRef(false)

  useEffect(() => {
    if (!authLoading && !session && !redirectedRef.current) {
      redirectedRef.current = true
      showToast('Please log in to open the sticker quiz.', 'info')
      navigate('auth')
    }
  }, [authLoading, session, navigate, showToast])

  if (authLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-slate-600 dark:text-slate-300">
        Checking your login session…
      </div>
    )
  }

  if (!session) {
    return null
  }

  return children
}
