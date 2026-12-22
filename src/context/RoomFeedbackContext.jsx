import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useApp } from './AppContext'
import { useAuth } from './AuthContext'
import {
  addRoomComment,
  deleteRoomComment,
  fetchAllRoomFeedback,
  getFriendlyFeedbackError,
  saveRoomRating,
  setRoomCommentLike,
  updateRoomComment,
} from '../lib/roomFeedback'

const RoomFeedbackContext = createContext(null)

/**
 * Shares live Supabase room ratings, comments, and helpful votes across
 * every RoomCard and RoomDetailModal on the Rooms page.
 */
export function RoomFeedbackProvider({ children }) {
  const { user, displayName } = useAuth()
  const { showToast } = useApp()
  const userId = user?.id ?? null

  const [ratings, setRatings] = useState([])
  const [comments, setComments] = useState([])
  const [likes, setLikes] = useState([])
  const [authorNames, setAuthorNames] = useState({})
  const [loading, setLoading] = useState(true)
  const [setupError, setSetupError] = useState('')

  const reload = useCallback(async () => {
    const result = await fetchAllRoomFeedback({ isSignedIn: Boolean(userId) })
    if (result.error) {
      setSetupError(getFriendlyFeedbackError(result.error))
      setLoading(false)
      return
    }
    setSetupError('')
    setRatings(result.ratings)
    setComments(result.comments)
    setLikes(result.likes)
    setAuthorNames(result.authorNames)
    setLoading(false)
  }, [userId])

  useEffect(() => {
    let active = true
    ;(async () => {
      if (active) await reload()
    })()
    return () => { active = false }
  }, [reload])

  const rateRoom = useCallback(async (roomId, topic, rating) => {
    if (!userId) return { ok: false }
    const previous = ratings

    // Optimistic UI update so star ratings respond instantly.
    setRatings((prev) => {
      const rest = prev.filter(
        (r) => !(r.room_id === roomId && r.user_id === userId && r.topic === topic)
      )
      if (rating === 0) return rest
      return [...rest, { room_id: roomId, user_id: userId, topic, rating }]
    })

    const { error } = await saveRoomRating({ roomId, userId, topic, rating })
    if (error) {
      setRatings(previous)
      showToast(getFriendlyFeedbackError(error), 'warning')
      return { ok: false }
    }
    return { ok: true }
  }, [userId, ratings, showToast])

  const postComment = useCallback(async (roomId, body) => {
    if (!userId) return { ok: false }
    const { data, error } = await addRoomComment({ roomId, authorId: userId, body })
    if (error) {
      showToast(getFriendlyFeedbackError(error), 'warning')
      return { ok: false }
    }
    setComments((prev) => [data, ...prev])
    if (displayName) {
      setAuthorNames((prev) => ({ ...prev, [userId]: displayName }))
    }
    return { ok: true }
  }, [userId, displayName, showToast])

  const editComment = useCallback(async (commentId, body) => {
    if (!userId) return { ok: false }
    const { data, error } = await updateRoomComment({ commentId, body })
    if (error) {
      showToast(getFriendlyFeedbackError(error), 'warning')
      return { ok: false }
    }
    setComments((prev) => prev.map((c) => (c.id === commentId ? data : c)))
    return { ok: true }
  }, [userId, showToast])

  const removeComment = useCallback(async (commentId) => {
    if (!userId) return { ok: false }
    const previousComments = comments
    const previousLikes = likes
    setComments((prev) => prev.filter((c) => c.id !== commentId))
    setLikes((prev) => prev.filter((l) => l.comment_id !== commentId))

    const { error } = await deleteRoomComment(commentId)
    if (error) {
      setComments(previousComments)
      setLikes(previousLikes)
      showToast(getFriendlyFeedbackError(error), 'warning')
      return { ok: false }
    }
    return { ok: true }
  }, [userId, comments, likes, showToast])

  const toggleLike = useCallback(async (commentId) => {
    if (!userId) return { ok: false }
    const alreadyLiked = likes.some(
      (l) => l.comment_id === commentId && l.user_id === userId
    )
    const shouldLike = !alreadyLiked
    const previousLikes = likes

    // Optimistic UI update so the Helpful count changes instantly.
    setLikes((prev) =>
      shouldLike
        ? [...prev, { comment_id: commentId, user_id: userId }]
        : prev.filter((l) => !(l.comment_id === commentId && l.user_id === userId))
    )

    const { error } = await setRoomCommentLike({ commentId, userId, shouldLike })
    if (error) {
      setLikes(previousLikes)
      showToast(getFriendlyFeedbackError(error), 'warning')
      return { ok: false }
    }
    return { ok: true }
  }, [userId, likes, showToast])

  const value = {
    ratings,
    comments,
    likes,
    authorNames,
    loading,
    setupError,
    reload,
    rateRoom,
    postComment,
    editComment,
    removeComment,
    toggleLike,
  }

  return (
    <RoomFeedbackContext.Provider value={value}>
      {children}
    </RoomFeedbackContext.Provider>
  )
}

export function useRoomFeedbackContext() {
  return useContext(RoomFeedbackContext)
}
