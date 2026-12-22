import { supabase, supabaseConfigError } from './supabase'

export function getFriendlyMessageError(error) {
  const msg = (error?.message || '').toLowerCase()
  if (
    msg.includes('could not find the table') ||
    msg.includes('does not exist') ||
    msg.includes('42p01')
  ) {
    return 'Live chat is not set up in Supabase yet. Run supabase/migrations/004_avatars_chat_and_realtime.sql in your Supabase SQL Editor.'
  }
  if (msg.includes('row-level security') || msg.includes('42501')) {
    return 'Messaging is only available after both students accept a connect request.'
  }
  return error?.message || 'Could not send message. Please try again.'
}

/**
 * Loads all messages for a single accepted connection in chronological order.
 */
export async function fetchMessagesForConnection(connectionId) {
  if (!supabase) return { data: [], error: new Error(supabaseConfigError) }
  return supabase
    .from('messages')
    .select('id, connection_id, sender_id, body, created_at')
    .eq('connection_id', connectionId)
    .order('created_at', { ascending: true })
}

/**
 * Inserts a new real-time chat message into public.messages.
 */
export async function sendChatMessage({ connectionId, senderId, body }) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  const cleaned = (body || '').trim()
  if (!cleaned) return { data: null, error: new Error('Message cannot be empty.') }

  return supabase
    .from('messages')
    .insert({
      connection_id: connectionId,
      sender_id: senderId,
      body: cleaned,
    })
    .select('id, connection_id, sender_id, body, created_at')
    .single()
}
