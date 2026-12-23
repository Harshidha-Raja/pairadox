import { getListingPhotoUrl } from '../../lib/listings'
import { stickersToQuizState } from '../../lib/stickerSync'
import { calculateCompatibility } from '../../services/compatibility'
import { formatINR } from '../../services/format'
import { getOptionLabel, QUIZ_QUESTIONS } from '../../data/quizQuestions'

export const FLAT_BHK_OPTIONS = ['1 BHK', '2 BHK', '3 BHK', '4 BHK']
export const ROOM_VACANCY_OPTIONS = [
  'Single Private',
  'Twin Sharing',
  'Triple Sharing',
  '2BHK Shared Flat',
  '3BHK Shared Flat',
]
export const FURNISHING_OPTIONS = ['Fully Furnished', 'Semi-Furnished', 'Unfurnished']
export const GENDER_OPTIONS = [
  { value: '', label: 'Any' },
  { value: 'Female', label: 'Girls only' },
  { value: 'Male', label: 'Boys only' },
  { value: 'Bachelors', label: 'Co-ed / Bachelors' },
]
export const AMENITY_OPTIONS = [
  { key: 'wifi', label: 'Wi-Fi' },
  { key: 'ac', label: 'AC' },
  { key: 'kitchen', label: 'Kitchen' },
  { key: 'attachedBath', label: 'Attached Bath' },
  { key: 'guardianApproved', label: 'Guardian-approved' },
]
export const SHARING_TYPE_OPTIONS = [
  { value: 'single', label: 'Single' },
  { value: 'two_sharing', label: '2-Sharing' },
  { value: 'three_sharing', label: '3-Sharing' },
  { value: 'full_flat', label: 'Full flat' },
]
export const AVAILABILITY_OPTIONS = [
  { value: 'immediate', label: 'Immediate' },
  { value: 'this_month', label: 'This month' },
  { value: 'may_june', label: 'May–June' },
  { value: 'custom', label: 'Custom date' },
]
export const PREFERRED_YEAR_OPTIONS = ['Any year', '1st year', '2nd year', '3rd year', '4th year / PG']

export function getSharingTypeLabel(value, tr = (s) => s) {
  const match = SHARING_TYPE_OPTIONS.find((opt) => opt.value === value)
  return match ? tr(match.label) : ''
}

export function getAvailabilityLabel(room, tr = (s) => s) {
  const lbl = room?.availabilityLabel
  if (lbl === 'immediate') return tr('Immediate')
  if (lbl === 'this_month') return tr('This month')
  if (lbl === 'may_june') return tr('May–June')
  if (lbl === 'custom') return formatShortDate(room?.moveInAvailable) || tr('Custom date')
  return formatShortDate(room?.moveInAvailable) || ''
}

export function isListingStale(room, days = 14) {
  if (!room || room.isDemo || room.status !== 'active' || room.listingKind !== 'room') return false
  const stamp = room.lastConfirmedAt || room.createdAt
  if (!stamp) return false
  const ageMs = Date.now() - new Date(stamp).getTime()
  return ageMs > days * 24 * 60 * 60 * 1000
}

export function buildShareListingUrl(room) {
  if (typeof window === 'undefined' || !room?.id) return ''
  const type = room.listingKind === 'flat' ? 'flats' : 'rooms'
  return `${window.location.origin}${window.location.pathname}#/rooms?type=${type}&room=${encodeURIComponent(room.id)}`
}

/**
 * Builds a WhatsApp share link from listing details WITHOUT any phone numbers.
 */
export function buildShareWhatsAppUrl(room, tr = (s) => s) {
  if (!room) return ''
  const url = buildShareListingUrl(room)
  const heading = room.buildingName || room.title
  const rent = formatListingRent(room, tr)
  const parts = [`*${heading}* (${room.locality})`]
  const sharing = getSharingTypeLabel(room.sharingType, tr)
  if (sharing) parts.push(`Type: ${sharing}`)
  parts.push(`Rent: ${rent.main}${rent.unit ? ` ${rent.unit}` : ''}`)
  if (room.listingKind === 'room' && room.availableBeds > 0) {
    parts.push(`Vacancies: ${room.availableBeds} open`)
  }
  const avail = getAvailabilityLabel(room, tr)
  if (avail) parts.push(`Available: ${avail}`)
  parts.push(`View on Pairadox: ${url}`)
  return `https://wa.me/?text=${encodeURIComponent(parts.join('\n'))}`
}

/**
 * Normalizes a Supabase public.listings row into the UI shape used by RoomCard,
 * RoomDetailModal, and Neighbourhood (keeps snake_case properties accessible too).
 */
export function normalizeListingRow(row) {
  if (!row) return null
  const imageSlots = (Array.isArray(row.image_paths) && row.image_paths.length > 0
    ? row.image_paths
    : Array.isArray(row.imageSlots) && row.imageSlots.length > 0
      ? row.imageSlots
      : ['twin']
  ).map(getListingPhotoUrl)

  return {
    id: row.id,
    listingKind: row.listing_kind || row.listingKind || 'room',
    ownerId: row.owner_id ?? row.ownerId ?? null,
    isDemo: Boolean(row.is_demo ?? row.isDemo),
    status: row.status || (row.isFilled ? 'filled' : 'active'),
    isFilled: (row.status || '') === 'filled' || Boolean(row.isFilled),
    rentType: row.rent_type || row.rentType || 'fixed',
    monthlyRent: row.monthly_rent ?? row.monthlyRent ?? null,
    totalRent: row.total_rent ?? row.totalRent ?? null,
    deposit: row.deposit ?? null,
    maintenance: row.maintenance ?? 0,
    maintenanceIncluded: Boolean(row.maintenance_included ?? row.maintenanceIncluded),
    brokerage: row.brokerage ?? null,
    brokeragePerPerson: row.brokerage_per_person ?? row.brokeragePerPerson ?? null,
    buildingName: row.building_name || row.buildingName || '',
    sharingType: row.sharing_type || row.sharingType || '',
    availabilityLabel: row.availability_label || row.availabilityLabel || '',
    preferredYear: row.preferred_year || row.preferredYear || '',
    lastConfirmedAt: row.last_confirmed_at || row.lastConfirmedAt || '',
    electricity: row.electricity || '',
    waterBilling: row.water_billing || row.waterBilling || '',
    foodIncluded: Boolean(row.food_included ?? row.foodIncluded),
    mealsProvided: Array.isArray(row.meals_provided) ? row.meals_provided : row.mealsProvided || [],
    title: row.title || 'Untitled listing',
    propertyType: row.property_type || row.propertyType || (row.listing_kind === 'flat' ? 'Flat' : 'Room'),
    locality: row.locality || 'Kattankulathur',
    areaNote: row.area_note || row.areaNote || '',
    publicLandmark: row.public_landmark || row.publicLandmark || '',
    distanceKm: row.distance_km != null ? Number(row.distance_km) : row.distanceKm ?? null,
    coordinates:
      row.lat != null && row.lng != null
        ? { lat: Number(row.lat), lng: Number(row.lng) }
        : row.coordinates || null,
    googleMapsUrl: row.google_maps_url || row.googleMapsUrl || '',
    useGooglePhotos: Boolean(row.use_google_photos ?? row.useGooglePhotos),
    googlePlaceQuery: row.google_place_query || row.googlePlaceQuery || '',
    commuteMins: row.commute_mins ?? row.commuteMins ?? null,
    roomType: row.room_type || row.roomType || '',
    configuration: row.configuration || '',
    areaSqft: row.area_sqft ?? row.areaSqft ?? null,
    bathrooms: row.bathrooms || '',
    totalBeds: row.total_beds ?? row.totalBeds ?? 1,
    availableBeds: row.available_beds ?? row.availableBeds ?? 0,
    furnishing: row.furnishing || '',
    wifi: Boolean(row.wifi),
    ac: Boolean(row.ac),
    kitchen: Boolean(row.kitchen),
    attachedBath: Boolean(row.attached_bath ?? row.attachedBath),
    genderPolicy: row.gender_policy || row.genderPolicy || '',
    guardianApproved: Boolean(row.guardian_approved ?? row.guardianApproved),
    moveInAvailable: row.move_in_available || row.moveInAvailable || '',
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    houseRules: row.house_rules || row.houseRules || {},
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    description: row.description || '',
    imageSlots,
    providerName: row.provider_name || row.providerName || '',
    providerType: row.provider_type || row.providerType || '',
    rejectionReason: row.rejection_reason || row.rejectionReason || '',
    createdAt: row.created_at || row.postedAt || '',
    updatedAt: row.updated_at || '',
  }
}

export function formatListingRent(room, tr = (s) => s) {
  if (room.rentType === 'contact' || (room.monthlyRent == null && room.rentType !== 'negotiable')) {
    return { main: tr('Contact for price'), unit: '' }
  }
  if (room.rentType === 'negotiable' && room.monthlyRent == null) {
    return { main: tr('Rent negotiable'), unit: '' }
  }
  if (room.listingKind === 'flat') {
    return {
      main: formatINR(room.monthlyRent),
      unit: room.rentType === 'negotiable' ? tr('/ mo · negotiable') : tr('/ mo'),
    }
  }
  return {
    main: formatINR(room.monthlyRent),
    unit: tr('/ person / mo'),
  }
}

export function getShortGenderLabel(policy = '', tr = (s) => s) {
  const lower = policy.toLowerCase()
  if (lower.includes('female') || lower.includes('women') || lower.includes('girl') || lower.includes('ladies')) {
    return tr('Girls')
  }
  if (lower.includes('male') && !lower.includes('female')) return tr('Boys')
  if (lower.includes('men') && !lower.includes('women')) return tr('Boys')
  if (lower.includes('bachelor') || lower.includes('any') || lower.includes('co-ed')) return tr('Any')
  return ''
}

export function getPrimaryCardBadge(room, tr = (s) => s) {
  if (room.isDemo) return tr('Demo')
  if (room.isFilled) return tr('Filled')
  if (room.listingKind === 'room' && room.availableBeds > 0) {
    return tr(`${room.availableBeds} ${room.availableBeds === 1 ? 'bed' : 'beds'} open`)
  }
  const gender = getShortGenderLabel(room.genderPolicy, tr)
  if (gender === tr('Girls')) return tr('Girls only')
  if (gender === tr('Boys')) return tr('Boys only')
  if (room.rentType === 'negotiable') return tr('Negotiable')
  return ''
}

export function getCardMetaLine(room, tr = (s) => s) {
  const parts = []
  if (room.listingKind === 'flat') {
    if (room.configuration) parts.push(tr(room.configuration))
    if (room.furnishing) parts.push(tr(room.furnishing))
    const gender = getShortGenderLabel(room.genderPolicy, tr)
    if (gender) parts.push(gender)
  } else {
    parts.push(tr(room.roomType || room.propertyType || 'Shared room'))
    if (room.totalBeds > 0) parts.push(`${room.totalBeds} ${tr('in flat')}`)
    const gender = getShortGenderLabel(room.genderPolicy, tr)
    if (gender) parts.push(gender)
  }
  return parts.join(' · ')
}

export function formatShortDate(dateStr) {
  if (!dateStr) return ''
  const parsed = new Date(dateStr)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export function buildPosterCompatibility(viewerProfile, posterProfile) {
  if (!viewerProfile || !posterProfile) return { score: null, stickerItems: [] }
  const viewerState = stickersToQuizState(viewerProfile.stickers || [])
  const posterState = stickersToQuizState(posterProfile.stickers || [])
  const viewerHasAnswers = Object.keys(viewerState.lifestyle || {}).length > 0
  const posterHasAnswers = Object.keys(posterState.lifestyle || {}).length > 0

  const stickerItems = QUIZ_QUESTIONS.filter((q) => posterState.lifestyle?.[q.id]).map((q) => {
    const val = posterState.lifestyle[q.id]
    const shared = Boolean(viewerState.lifestyle?.[q.id] && viewerState.lifestyle[q.id] === val)
    return {
      questionId: q.id,
      value: val,
      label: `${q.category}: ${getOptionLabel(q.id, val)}`,
      shared,
    }
  })

  if (!viewerHasAnswers || !posterHasAnswers) {
    return { score: null, stickerItems }
  }

  const result = calculateCompatibility(
    { lifestyle: viewerState.lifestyle, importance: viewerState.importance || {} },
    { lifestyle: posterState.lifestyle, importance: posterState.importance || {} }
  )
  return {
    score: typeof result?.score === 'number' ? result.score : null,
    stickerItems,
  }
}

export function getFirstName(name = '') {
  const cleaned = String(name || '').trim()
  if (!cleaned) return 'Student'
  return cleaned.split(/\s+/)[0]
}

// --- Hash URL query parameter helpers (custom hash router: #/rooms?type=flats&...) ---
export function readRoomsQueryParams() {
  if (typeof window === 'undefined') return new URLSearchParams()
  const hash = window.location.hash || ''
  const qIndex = hash.indexOf('?')
  return new URLSearchParams(qIndex >= 0 ? hash.slice(qIndex + 1) : '')
}

export function writeRoomsQueryParams(paramsObj) {
  if (typeof window === 'undefined') return
  // Closing a listing can trigger a final sync while Rooms animates out.
  // Keep the destination URL when navigation has already started.
  if (!/^#\/?rooms(?:\?|$)/.test(window.location.hash)) return
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(paramsObj)) {
    if (value === undefined || value === null || value === '' || value === false) continue
    if (Array.isArray(value)) {
      if (value.length > 0) params.set(key, value.join(','))
      continue
    }
    params.set(key, String(value))
  }
  const qs = params.toString()
  const nextHash = qs ? `#/rooms?${qs}` : '#/rooms'
  if (window.location.hash !== nextHash) {
    window.history.replaceState(null, '', nextHash)
  }
}
