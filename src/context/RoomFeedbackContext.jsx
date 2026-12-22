import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useApp } from './AppContext'
import { useAuth } from './AuthContext'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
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

  // Subscribe to Supabase Realtime so ratings, comments & likes update live without refreshing.
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || setupError) return

    const fetchAuthorName = async (authorId) => {
      if (!userId || !authorId) return
      const { data } = await supabase
        .from('profiles')
        .select('id, display_name')
        .eq('id', authorId)
        .maybeSingle()
      if (data?.display_name) {
        setAuthorNames((prev) => ({ ...prev, [data.id]: data.display_name }))
      }
    }

    const channel = supabase
      .channel('room-feedback-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_ratings' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const old = payload.old
            if (!old) return
            setRatings((prev) =>
              prev.filter(
                (r) =>
                  !(r.room_id === old.room_id && r.user_id === old.user_id && r.topic === old.topic)
              )
            )
            return
          }
          const row = payload.new
          if (!row) return
          setRatings((prev) => {
            const rest = prev.filter(
              (r) =>
                !(r.room_id === row.room_id && r.user_id === row.user_id && r.topic === row.topic)
            )
            return [...rest, row]
          })
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_comments' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new
            if (!row) return
            setComments((prev) => (prev.some((c) => c.id === row.id) ? prev : [row, ...prev]))
            fetchAuthorName(row.author_id)
          } else if (payload.eventType === 'UPDATE') {
            const row = payload.new
            if (!row) return
            setComments((prev) => prev.map((c) => (c.id === row.id ? row : c)))
          } else if (payload.eventType === 'DELETE') {
            const oldId = payload.old?.id
            if (!oldId) return
            setComments((prev) => prev.filter((c) => c.id !== oldId))
            setLikes((prev) => prev.filter((l) => l.comment_id !== oldId))
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_comment_likes' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new
            if (!row) return
            setLikes((prev) =>
              prev.some((l) => l.comment_id === row.comment_id && l.user_id === row.user_id)
                ? prev
                : [...prev, row]
            )
          } else if (payload.eventType === 'DELETE') {
            const old = payload.old
            if (!old) return
            setLikes((prev) =>
              prev.filter(
                (l) => !(l.comment_id === old.comment_id && l.user_id === old.user_id)
              )
            )
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, setupError])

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
    setComments((prev) => (prev.some((c) => c.id === data.id) ? prev : [data, ...prev]))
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
