import { supabase, supabaseConfigError } from './supabase'

export function getFriendlyConnectionError(error) {
  const msg = (error?.message || '').toLowerCase()
  if (msg.includes('could not find the table') || msg.includes('does not exist') || msg.includes('42p01')) {
    return 'Connect requests are not set up in Supabase yet. Run supabase/migrations/002_connections_and_contacts.sql in your Supabase SQL Editor first.'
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
  const fields = 'id, display_name, stickers, note, paused, created_at'
  const query = columns => supabase
    .from('profiles')
    .select(columns)
    .neq('id', myUserId)
    .eq('paused', false)
    .order('created_at', { ascending: false })

  // Support both migrations independently while preserving profile photos.
  let result = await query(fields + ', avatar_url, photos, gender')
  const missing = name => ['42703', 'PGRST204'].includes(result.error?.code)
    && name.test(result.error.message || '')
  if (missing(/gender/i)) result = await query(fields + ', avatar_url, photos')
  else if (missing(/avatar_url|photos/i)) result = await query(fields + ', gender')
  if (missing(/gender|avatar_url|photos/i)) result = await query(fields)
  return result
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
 */
export async function sendConnectionRequest({ requesterId, receiverId }) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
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
