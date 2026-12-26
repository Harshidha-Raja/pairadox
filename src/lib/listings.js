import { supabase, supabaseConfigError } from './supabase'

const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const PHOTO_BUCKET = 'listing-photos'
const PHONE_PATTERN = /^\+?[0-9]{10,13}$/

/**
 * Strips spaces, dashes, and parentheses while preserving an optional leading +.
 * Returns '' if empty.
 */
export function cleanPhoneNumber(raw) {
  const str = String(raw || '').trim()
  if (!str) return ''
  const hasPlus = str.startsWith('+')
  const digits = str.replace(/\D/g, '')
  if (!digits) return ''
  return hasPlus ? `+${digits}` : digits
}

export function isValidPhoneNumber(cleaned) {
  return !cleaned || PHONE_PATTERN.test(cleaned)
}

/**
 * Normalizes a 10-digit Indian phone number (with optional +91 / 91 / 0 prefix)
 * to "+91XXXXXXXXXX". Returns null when invalid, or '' when blank.
 */
export function normalizeIndianPhone(raw) {
  const str = String(raw || '').trim()
  if (!str) return ''
  let digits = str.replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2)
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1)
  if (!/^[6-9]\d{9}$/.test(digits)) return null
  return `+91${digits}`
}

/**
 * Checks whether an invite code is currently live (unused and not expired).
 */
export async function checkInviteCode(code) {
  if (!supabase || !code || !/^[A-Za-z0-9_-]{24,64}$/.test(code)) {
    return { valid: false, error: null }
  }
  const { data, error } = await supabase.rpc('is_valid_submission_invite', { p_code: code })
  if (error) return { valid: false, error }
  return { valid: Boolean(data), error: null }
}

export function getFriendlyListingError(error) {
  const msg = (error?.message || '').toLowerCase()
  if (msg.includes('row-level security') || msg.includes('42501') || msg.includes('permission denied')) {
    return 'You do not have permission to perform this action.'
  }
  if (msg.includes('invalid, expired, or already-used invite')) {
    return 'This submission link is invalid, expired, or has already been used.'
  }
  if (msg.includes('consent is required')) {
    return 'Please confirm you agree to share these listing details before submitting.'
  }
  return error?.message || 'Could not load or update listings. Please try again.'
}

export function getListingPhotoUrl(pathOrSlot) {
  if (!pathOrSlot || !supabase) return pathOrSlot || ''
  if (
    pathOrSlot.startsWith('data:') ||
    pathOrSlot.startsWith('http://') ||
    pathOrSlot.startsWith('https://') ||
    !pathOrSlot.includes('/')
  ) {
    return pathOrSlot
  }
  const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(pathOrSlot)
  return data?.publicUrl || pathOrSlot
}

/**
 * Checks whether the currently signed-in user is listed in public.app_admins.
 */
export async function checkIsAdmin() {
  if (!supabase) return { isAdmin: false, error: null }
  const { data, error } = await supabase.rpc('is_admin')
  if (error) return { isAdmin: false, error }
  return { isAdmin: Boolean(data), error: null }
}

/**
 * Fetches listings with server-side filters applied wherever practical.
 * Anon/non-admin callers receive only active/filled rows (plus their own rows) via RLS.
 */
export async function fetchListings(filters = {}) {
  if (!supabase) return { data: [], error: new Error(supabaseConfigError) }

  let query = supabase
    .from('listings')
    .select('*')
    .order('created_at', { ascending: false })

  if (filters.kind === 'flat' || filters.kind === 'room') {
    query = query.eq('listing_kind', filters.kind)
  }
  if (filters.ownerId) {
    query = query.eq('owner_id', filters.ownerId)
  }
  if (filters.status) {
    query = query.eq('status', filters.status)
  } else if (!filters.includeAllStatuses) {
    query = query.in('status', filters.includeFilled ? ['active', 'filled'] : ['active'])
  }
  if (filters.locality) {
    query = query.eq('locality', filters.locality)
  }
  if (filters.roomType) {
    const safeRoomType = String(filters.roomType).replace(/[,()]/g, '').trim()
    if (safeRoomType) {
      query = query.or(`room_type.eq.${safeRoomType},configuration.eq.${safeRoomType}`)
    }
  }
  if (filters.configuration) {
    query = query.eq('configuration', filters.configuration)
  }
  if (filters.sharingType) {
    query = query.eq('sharing_type', filters.sharingType)
  }
  if (filters.availabilityLabel) {
    query = query.eq('availability_label', filters.availabilityLabel)
  }
  if (filters.buildingName) {
    const safeBuilding = String(filters.buildingName).replace(/[,()%]/g, '').trim()
    if (safeBuilding) {
      query = query.ilike('building_name', `%${safeBuilding}%`)
    }
  }
  if (filters.gender) {
    query = query.ilike('gender_policy', `%${filters.gender}%`)
  }
  if (filters.rentMin != null && filters.rentMin !== '') {
    query = query.gte('monthly_rent', Number(filters.rentMin))
  }
  if (filters.rentMax != null && filters.rentMax !== '') {
    query = query.lte('monthly_rent', Number(filters.rentMax))
  }
  if (filters.availableFrom) {
    query = query.lte('move_in_available', filters.availableFrom)
  }
  if (!filters.includeAllStatuses && !filters.ownerId && filters.kind === 'room') {
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    query = query.or(`is_demo.eq.true,last_confirmed_at.gte.${cutoff}`)
  }
  if (filters.wifiOnly) query = query.eq('wifi', true)
  if (filters.acOnly) query = query.eq('ac', true)
  if (filters.kitchenOnly) query = query.eq('kitchen', true)
  if (filters.attachedBathOnly) query = query.eq('attached_bath', true)
  if (filters.guardianOnly) query = query.eq('guardian_approved', true)
  if (Array.isArray(filters.amenities) && filters.amenities.length > 0) {
    query = query.contains('amenities', filters.amenities)
  }

  return query
}

export async function fetchListingById(listingId) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  return supabase.from('listings').select('*').eq('id', listingId).maybeSingle()
}

/**
 * Fetches phone/WhatsApp for a listing from public.listing_contacts.
 * RLS restricts SELECT to authenticated users only; anon receives nothing.
 */
export async function fetchContact(listingId) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  return supabase
    .from('listing_contacts')
    .select('listing_id, phone, whatsapp, email, updated_at')
    .eq('listing_id', listingId)
    .maybeSingle()
}

function pickStudentFields(payload = {}) {
  const allowed = [
    'title', 'property_type', 'locality', 'area_note', 'public_landmark', 'google_maps_url',
    'distance_km', 'lat', 'lng', 'commute_mins', 'rent_type', 'monthly_rent',
    'total_rent', 'deposit', 'maintenance', 'maintenance_included', 'brokerage',
    'electricity', 'water_billing', 'food_included', 'meals_provided',
    'room_type', 'configuration', 'area_sqft', 'bathrooms', 'total_beds',
    'available_beds', 'furnishing', 'wifi', 'ac', 'kitchen', 'attached_bath',
    'gender_policy', 'move_in_available', 'amenities', 'house_rules',
    'highlights', 'description', 'image_paths',
    'building_name', 'sharing_type', 'brokerage_per_person',
    'availability_label', 'preferred_year', 'last_confirmed_at',
  ]
  const out = {}
  for (const key of allowed) {
    if (key in payload) out[key] = payload[key]
  }
  return out
}

/**
 * Creates a student room vacancy (always listing_kind = 'room', status = 'active').
 * Students connect via in-app chat (listing_contacts is admin-managed only).
 */
export async function createListing(payload, userId) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  const row = {
    ...pickStudentFields(payload || {}),
    listing_kind: 'room',
    owner_id: userId,
    is_demo: false,
    guardian_approved: false,
    status: payload?.status === 'filled' ? 'filled' : 'active',
  }

  return supabase.from('listings').insert(row).select('*').single()
}

/**
 * Updates editable fields on an existing listing (restricted fields are also blocked by DB trigger).
 */
export async function updateListing(listingId, payload) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  const updates = pickStudentFields(payload || {})

  return supabase
    .from('listings')
    .update(updates)
    .eq('id', listingId)
    .select('*')
    .single()
}

export async function setListingStatus(listingId, status, rejectionReason = undefined) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  const patch = { status }
  if (rejectionReason !== undefined) {
    patch.rejection_reason = rejectionReason?.trim() || null
  } else if (status === 'active') {
    patch.rejection_reason = null
  }
  return supabase
    .from('listings')
    .update(patch)
    .eq('id', listingId)
    .select('*')
    .single()
}

export async function deleteListing(listingId) {
  if (!supabase) return { error: new Error(supabaseConfigError) }
  return supabase.from('listings').delete().eq('id', listingId)
}

/**
 * Confirms an active room vacancy is still available (resets the 14/30-day freshness clock).
 */
export async function confirmListingAvailability(listingId) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  return supabase
    .from('listings')
    .update({ last_confirmed_at: new Date().toISOString() })
    .eq('id', listingId)
    .select('*')
    .single()
}

/**
 * Fetches distinct building names from existing public listings for autocomplete suggestions.
 */
export async function fetchBuildingSuggestions() {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('listings')
    .select('building_name')
    .not('building_name', 'is', null)
    .in('status', ['active', 'filled'])
    .limit(200)
  if (error || !data) return []
  return [...new Set(data.map((r) => String(r.building_name || '').trim()).filter(Boolean))].sort()
}

function detectPhotoMime(file) {
  if (!file) return null
  const rawType = String(file.type || '').toLowerCase()
  if (rawType === 'image/jpg') return 'image/jpeg'
  if (ALLOWED_PHOTO_TYPES.has(rawType)) return rawType
  // Some mobile browsers omit file.type on camera/gallery picks — fall back to file extension.
  const name = String(file.name || '').toLowerCase()
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg'
  if (name.endsWith('.png')) return 'image/png'
  if (name.endsWith('.webp')) return 'image/webp'
  return null
}

/**
 * Uploads a jpeg/png/webp image (max 5 MB) to the listing-photos bucket.
 * Signed-in students write to <userId>/; invited landlords/brokers write to submissions/<inviteCode>/.
 */
export async function uploadListingPhoto({ file, userId, inviteCode }) {
  if (!supabase) return { path: null, url: null, error: new Error(supabaseConfigError) }
  const mimeType = detectPhotoMime(file)
  if (!mimeType) {
    return { path: null, url: null, error: new Error('Upload a JPEG, PNG, or WebP image (iPhone HEIC photos must be saved as JPEG/PNG).') }
  }
  if (file.size > MAX_PHOTO_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1)
    return { path: null, url: null, error: new Error(`This photo is ${mb} MB. Each photo must be 5 MB or smaller.`) }
  }

  const folder = inviteCode ? `submissions/${inviteCode}` : userId
  if (!folder) {
    return { path: null, url: null, error: new Error('Missing upload owner or invite code.') }
  }

  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg'
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const path = `${folder}/${fileName}`

  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, {
    contentType: mimeType,
    upsert: false,
  })
  if (error) return { path: null, url: null, error }

  return { path, url: getListingPhotoUrl(path), error: null }
}

/**
 * Submits a landlord/broker flat using a live invite code via the security definer RPC.
 */
export async function submitProperty(payload) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  const normalizedPhone = normalizeIndianPhone(payload.phone)
  const normalizedWhatsapp = normalizeIndianPhone(payload.whatsapp)
  if (normalizedPhone === null || normalizedWhatsapp === null) {
    return { data: null, error: new Error('Enter valid 10-digit Indian phone numbers.') }
  }
  if (!normalizedPhone && !normalizedWhatsapp) {
    return { data: null, error: new Error('Enter at least one phone or WhatsApp number.') }
  }
  return supabase.rpc('submit_property', {
    p_invite_code: payload.inviteCode,
    p_title: payload.title,
    p_locality: payload.locality,
    p_provider_name: payload.providerName,
    p_provider_type: payload.providerType,
    p_phone: normalizedPhone || normalizedWhatsapp,
    p_whatsapp: normalizedWhatsapp || normalizedPhone,
    p_email: payload.email?.trim() || null,
    p_rent_type: payload.rentType || 'contact',
    p_monthly_rent: payload.monthlyRent != null && payload.monthlyRent !== '' ? Number(payload.monthlyRent) : null,
    p_total_rent: payload.totalRent != null && payload.totalRent !== '' ? Number(payload.totalRent) : null,
    p_deposit: payload.deposit != null && payload.deposit !== '' ? Number(payload.deposit) : null,
    p_maintenance: Number(payload.maintenance || 0),
    p_configuration: payload.configuration || null,
    p_furnishing: payload.furnishing || null,
    p_gender_policy: payload.genderPolicy || null,
    p_move_in_available: payload.moveInAvailable || null,
    p_public_landmark: payload.publicLandmark || null,
    p_address: payload.address?.trim() || null,
    p_description: payload.description || null,
    p_amenities: Array.isArray(payload.amenities) ? payload.amenities : [],
    p_image_paths: Array.isArray(payload.imagePaths) ? payload.imagePaths : [],
    p_consent: Boolean(payload.consent),
  })
}

// --- Saved listings (authenticated per-user) ---
export async function fetchSavedListingIds(userId) {
  if (!supabase || !userId) return { data: [], error: null }
  const { data, error } = await supabase
    .from('saved_listings')
    .select('listing_id')
    .eq('user_id', userId)
  if (error) return { data: [], error }
  return { data: (data || []).map((row) => row.listing_id), error: null }
}

export async function toggleSavedListing({ userId, listingId, shouldSave }) {
  if (!supabase) return { error: new Error(supabaseConfigError) }
  if (shouldSave) {
    return supabase.from('saved_listings').insert({ user_id: userId, listing_id: listingId })
  }
  return supabase
    .from('saved_listings')
    .delete()
    .eq('user_id', userId)
    .eq('listing_id', listingId)
}

// --- Reports & moderation ---
export async function submitListingReport({ targetType, targetId, listingId, reporterId, reason, details }) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  return supabase
    .from('listing_reports')
    .insert({
      target_type: targetType,
      target_id: targetId,
      listing_id: listingId || (targetType === 'listing' ? targetId : null),
      reporter_id: reporterId,
      reason,
      details: details?.trim() || null,
      status: 'open',
    })
    .select('*')
    .single()
}

export async function fetchListingReports() {
  if (!supabase) return { data: [], error: new Error(supabaseConfigError) }
  return supabase
    .from('listing_reports')
    .select('*')
    .order('created_at', { ascending: false })
}

export async function updateListingReportStatus(reportId, status) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  return supabase
    .from('listing_reports')
    .update({ status })
    .eq('id', reportId)
    .select('*')
    .single()
}

// --- Admin submission invites ---
export async function fetchSubmissionInvites() {
  if (!supabase) return { data: [], error: new Error(supabaseConfigError) }
  return supabase
    .from('submission_invites')
    .select('*')
    .order('created_at', { ascending: false })
}

export async function createSubmissionInvite({ label, expiresAt, createdBy, code }) {
  if (!supabase) return { data: null, error: new Error(supabaseConfigError) }
  const inviteCode = code || Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
  return supabase
    .from('submission_invites')
    .insert({
      code: inviteCode,
      label: label?.trim() || null,
      expires_at: expiresAt,
      created_by: createdBy,
    })
    .select('*')
    .single()
}
