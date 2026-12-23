import { useEffect, useMemo, useState } from 'react'
import { ROOM_PHOTOS, resolveRoomPhoto } from '../assets/rooms'
import { configured, fetchPlacePhotos, loadMaps } from '../services/roomMaps'

// In-memory session cache only (never saved to localStorage/DB to comply with Google Maps terms).
const photoCache = new Map()
const inFlight = new Map()

/**
 * True when a listing has at least one photo uploaded/provided by the user
 * (data URL or external URL rather than a built-in fallback slot name).
 */
export function hasUploadedRoomPhoto(room) {
  return (room?.imageSlots || []).some((slot) => typeof slot === 'string' && slot.trim() && !ROOM_PHOTOS[slot])
}

function getGoogleQuery(room) {
  if (!room?.useGooglePhotos || hasUploadedRoomPhoto(room)) return ''
  return room.googlePlaceQuery?.trim() || `${room.title} ${room.locality} Chennai`
}

async function loadRoomGooglePhotos(query, coordinates) {
  if (photoCache.has(query)) return photoCache.get(query)
  if (inFlight.has(query)) return inFlight.get(query)

  const promise = loadMaps()
    .then((maps) => fetchPlacePhotos(maps, query, coordinates, 3))
    .then((items) => {
      photoCache.set(query, items)
      return items
    })
    .catch(() => {
      // Cache empty result for this session so we don't repeatedly hammer the API on failure.
      photoCache.set(query, [])
      return []
    })
    .finally(() => {
      inFlight.delete(query)
    })

  inFlight.set(query, promise)
  return promise
}

/**
 * Resolves room photos in priority order:
 * 1. User-uploaded photos always win (Google Maps photos are never forced over them).
 * 2. Opt-in live Google Places photos (only when VITE_GOOGLE_MAPS_API_KEY is configured).
 * 3. Bundled local fallback demo images.
 */
export function useRoomPhotos(room) {
  const uploaded = hasUploadedRoomPhoto(room)
  const query = configured && !uploaded && room?.useGooglePhotos ? getGoogleQuery(room) : ''
  const lat = room?.coordinates?.lat
  const lng = room?.coordinates?.lng

  const imageSlots = room?.imageSlots
  const fallbackPhotos = useMemo(() => {
    const slots = imageSlots?.length ? imageSlots : ['twin']
    return slots.map((slot) => ({
      src: resolveRoomPhoto(slot),
      attribution: '',
      attributionUrl: '',
      googleMapsUrl: '',
    }))
  }, [imageSlots])

  const [fetched, setFetched] = useState({ query: '', items: [] })

  useEffect(() => {
    if (!query || photoCache.has(query)) return
    let active = true
    const bias = lat != null && lng != null ? { lat, lng } : undefined
    loadRoomGooglePhotos(query, bias).then((items) => {
      if (active) setFetched({ query, items })
    })
    return () => { active = false }
  }, [query, lat, lng])

  const cachedItems = query && photoCache.has(query) ? photoCache.get(query) : null
  const activeGooglePhotos = cachedItems?.length
    ? cachedItems
    : query && fetched.query === query && fetched.items.length > 0
      ? fetched.items
      : null

  if (uploaded) {
    return { photos: fallbackPhotos, source: 'uploaded' }
  }
  if (activeGooglePhotos) {
    return { photos: activeGooglePhotos, source: 'google' }
  }
  return { photos: fallbackPhotos, source: 'fallback' }
}
