import { queryWithOptionalFields } from './profileDetails'
import { stickersToQuizState } from './stickerSync'
import { supabase, supabaseConfigError } from './supabase'

/**
 * Converts a live public.profiles row into the shared student profile shape used by Discover & modals.
 * Never fabricates private fields (age, budget, room type, or locality).
 */
export function toPublicStudentProfile(row) {
  if (!row) return null
  const quiz = stickersToQuizState(row.stickers)
  const name = row.display_name || 'Student'
  const photos = Array.isArray(row.photos) && row.photos.length
    ? row.photos
    : row.avatar_url ? [row.avatar_url] : []
  const languages = Array.isArray(row.languages) ? row.languages : []
  const genderLabel = row.gender === 'male'
    ? 'Male student'
    : row.gender === 'female'
      ? 'Female student'
      : ''
  return {
    id: row.id,
    name,
    photoUrl: row.avatar_url || '',
    photos,
    bio: row.note || '',
    gender: row.gender || '',
    languages,
    interests: languages,
    course: 'SRM KTR',
    locality: genderLabel,
    createdAt: row.created_at || new Date().toISOString(),
    stickerCount: Object.values(quiz.lifestyle).filter(Boolean).length,
    lifestyle: quiz.lifestyle,
    importance: quiz.importance,
    isLiveProfile: true,
    avatar: { bg: '#FFE0EB', ring: '#ff3b6b', skin: '#D49A6A', hair: '#1E293B', shirt: '#ff3b6b' },
  }
}

export function getFriendlyConnectionError(error) {
  const msg = (error?.message || '').toLowerCase()
  if (msg.includes('could not find the table') || msg.includes('does not exist') || msg.includes('42p01')) {
    return 'Connect requests are temporarily unavailable. Please try again shortly.'
  }
  if (msg.includes('duplicate key') || msg.includes('23505')) {
    return 'You have already sent a connect request to this student.'
  }
  if (msg.includes('row-level security') || msg.includes('42501')) {
    return 'You do not have permission to perform this action.'
  }
  return error?.message || 'Something went wrong. Please try again.'
}

/**
 * Fetches all active student profiles except the signed-in user.
 */
export async function fetchOtherProfiles(myUserId) {
  if (!supabase) return { data: [], error: new Error(supabaseConfigError) }
  return queryWithOptionalFields(columns => supabase
    .from('profiles')
    .select(columns)
    .neq('id', myUserId)
    .eq('paused', false)
    .order('created_at', { ascending: false }))
}

/**
 * Fetches every connection row involving the signed-in user (sent or received).
 */
export async function fetchMyConnections(myUserId) {
  if (!supabase) return { data: [], error: new Error(supabaseConfigError) }
  return supabase
    .from('connections')
    .select('id, requester, receiver, status, created_at')
    .or(`requester.eq.${myUserId},receiver.eq.${myUserId}`)
    .order('created_at', { ascending: false })
}

/**
 * Sends a pending connect request from requesterId to receiverId.
 * Always checks for an existing connection in EITHER direction first so reverse duplicates
 * (e.g., B requesting A when A->B is already accepted or pending) are never created.
 */
export async function sendConnectionRequest({ requesterId, receiverId }) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }

  const existingRes = await supabase
    .from('connections')
    .select('id, requester, receiver, status, created_at')
    .or(
      `and(requester.eq.${requesterId},receiver.eq.${receiverId}),and(requester.eq.${receiverId},receiver.eq.${requesterId})`
    )
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!existingRes.error && existingRes.data) {
    return { data: existingRes.data, error: null, alreadyExists: true }
  }

  return supabase
    .from('connections')
    .insert({
      requester: requesterId,
      receiver: receiverId,
      status: 'pending',
    })
    .select('id, requester, receiver, status, created_at')
    .single()
}

/**
 * Accepts or declines an incoming connect request (enforced by RLS: receiver = auth.uid()).
 */
export async function respondToConnection({ connectionId, status }) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  return supabase
    .from('connections')
    .update({ status })
    .eq('id', connectionId)
    .select('id, requester, receiver, status, created_at')
    .single()
}

/**
 * Fetches the contact row for a specific user (RLS returns a row only for self or accepted match).
 */
export async function fetchContact(userId) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  return supabase
    .from('contacts')
    .select('user_id, phone')
    .eq('user_id', userId)
    .maybeSingle()
}

/**
 * Fetches contact rows for multiple user IDs. RLS automatically filters out unconnected users.
 */
export async function fetchContactsForUsers(userIds = []) {
  if (!supabase) return { data: [], error: new Error(supabaseConfigError) }
  if (!userIds.length) return { data: [], error: null }
  return supabase
    .from('contacts')
    .select('user_id, phone')
    .in('user_id', userIds)
}

/**
 * Saves the signed-in student's own phone number privately in public.contacts.
 */
export async function saveOwnContact({ userId, phone }) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  const cleaned = (phone || '').trim()
  return supabase
    .from('contacts')
    .upsert({ user_id: userId, phone: cleaned || null }, { onConflict: 'user_id' })
    .select('user_id, phone')
    .single()
}
