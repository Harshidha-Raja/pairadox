import { supabase, supabaseConfigError } from './supabase'

export function getFriendlyFeedbackError(error) {
  const msg = (error?.message || '').toLowerCase()
  if (
    msg.includes('could not find the table') ||
    msg.includes('does not exist') ||
    msg.includes('42p01')
  ) {
    return 'Shared room reviews are not set up in Supabase yet. Run supabase/migrations/003_room_feedback.sql in your Supabase SQL Editor.'
  }
  if (msg.includes('row-level security') || msg.includes('42501')) {
    return 'Please sign in to rate, comment, or vote helpful.'
  }
  return error?.message || 'Could not update room feedback. Please try again.'
}

/**
 * Loads all room ratings, comments, and helpful votes from Supabase.
 * Also fetches commenter display names when the user is signed in.
 */
export async function fetchAllRoomFeedback({ isSignedIn }) {
  if (!supabase) {
    return { ratings: [], comments: [], likes: [], authorNames: {}, error: new Error(supabaseConfigError) }
  }

  const [ratingsRes, commentsRes, likesRes] = await Promise.all([
    supabase.from('room_ratings').select('room_id, user_id, topic, rating'),
    supabase
      .from('room_comments')
      .select('id, room_id, author_id, body, edited, created_at')
      .order('created_at', { ascending: false }),
    supabase.from('room_comment_likes').select('comment_id, user_id'),
  ])

  const firstError = ratingsRes.error || commentsRes.error || likesRes.error
  if (firstError) {
    return { ratings: [], comments: [], likes: [], authorNames: {}, error: firstError }
  }

  const comments = commentsRes.data || []
  const authorNames = {}

  if (isSignedIn && comments.length > 0) {
    const authorIds = [...new Set(comments.map((c) => c.author_id).filter(Boolean))]
    if (authorIds.length > 0) {
      const profilesRes = await supabase
        .from('profiles')
        .select('id, display_name')
        .in('id', authorIds)

      if (!profilesRes.error && profilesRes.data) {
        for (const p of profilesRes.data) {
          authorNames[p.id] = p.display_name
        }
      }
    }
  }

  return {
    ratings: ratingsRes.data || [],
    comments,
    likes: likesRes.data || [],
    authorNames,
    error: null,
  }
}

export async function saveRoomRating({ roomId, userId, topic, rating }) {
  if (!supabase) return { error: new Error(supabaseConfigError) }
  if (rating === 0) {
    return supabase
      .from('room_ratings')
      .delete()
      .eq('room_id', roomId)
      .eq('user_id', userId)
      .eq('topic', topic)
  }
  return supabase
    .from('room_ratings')
    .upsert(
      {
        room_id: roomId,
        user_id: userId,
        topic,
        rating,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'room_id,user_id,topic' }
    )
}

export async function addRoomComment({ roomId, authorId, body }) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  return supabase
    .from('room_comments')
    .insert({ room_id: roomId, author_id: authorId, body: body.trim() })
    .select('id, room_id, author_id, body, edited, created_at')
    .single()
}

export async function updateRoomComment({ commentId, body }) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  return supabase
    .from('room_comments')
    .update({ body: body.trim(), edited: true })
    .eq('id', commentId)
    .select('id, room_id, author_id, body, edited, created_at')
    .single()
}

export async function deleteRoomComment(commentId) {
  if (!supabase) return { error: new Error(supabaseConfigError) }
  return supabase.from('room_comments').delete().eq('id', commentId)
}

export async function setRoomCommentLike({ commentId, userId, shouldLike }) {
  if (!supabase) return { error: new Error(supabaseConfigError) }
  if (shouldLike) {
    return supabase
      .from('room_comment_likes')
      .insert({ comment_id: commentId, user_id: userId })
  }
  return supabase
    .from('room_comment_likes')
    .delete()
    .eq('comment_id', commentId)
    .eq('user_id', userId)
}
