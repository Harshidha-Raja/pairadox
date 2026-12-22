import { supabase, supabaseConfigError } from './supabase'

export function getFriendlyAvatarError(error) {
  const msg = (error?.message || '').toLowerCase()
  if (
    msg.includes('bucket not found') ||
    msg.includes('avatar_url') ||
    msg.includes('column') && msg.includes('photos') ||
    msg.includes('42703')
  ) {
    return 'Profile photo storage is not set up in Supabase yet. Run supabase/migrations/004_avatars_chat_and_realtime.sql in your Supabase SQL Editor.'
  }
  if (msg.includes('row-level security') || msg.includes('42501')) {
    return 'Please sign in again to update your profile photos.'
  }
  return error?.message || 'Could not update your profile photo. Please try again.'
}

/**
 * Uploads a resized image Blob to the Supabase "avatars" Storage bucket
 * inside the signed-in user's own folder (<userId>/<timestamp>.webp)
 * and returns its public URL.
 */
export async function uploadAvatarBlob({ userId, blob }) {
  if (!supabase) return { url: null, error: new Error(supabaseConfigError) }
  if (!userId || !blob) return { url: null, error: new Error('Missing user or image file.') }

  const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.webp`
  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, blob, {
      contentType: blob.type || 'image/webp',
      upsert: false,
    })

  if (uploadError) {
    return { url: null, error: uploadError }
  }

  const { data } = supabase.storage.from('avatars').getPublicUrl(filePath)
  return { url: data?.publicUrl || null, error: null }
}

/**
 * Saves avatar_url (first photo) and photos array onto public.profiles.
 */
export async function saveProfilePhotos({ userId, photos }) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  if (!userId) return { data: null, error: new Error('You must be logged in.') }

  const cleanPhotos = (Array.isArray(photos) ? photos : []).filter(Boolean).slice(0, 3)
  return supabase
    .from('profiles')
    .update({
      avatar_url: cleanPhotos[0] || null,
      photos: cleanPhotos,
    })
    .eq('id', userId)
    .select('id, display_name, stickers, note, paused, avatar_url, photos, created_at')
    .single()
}
