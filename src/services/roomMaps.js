// Public reference points only. Map data © OpenStreetMap contributors (ODbL).
// Kattankulathur and Potheri stations, Guduvancheri and Urapakkam stations,
// and the SRMIST campus are reference points, never the locations of the demo flats.
const stations = {
  Kattankulathur: [12.80556, 80.02663],
  Potheri: [12.82076, 80.03687],
  Guduvanchery: [12.84523, 80.05765],
  Urapakkam: [12.86737, 80.07202],
}
export const campus = 'SRMIST, Kattankulathur'
export const landmarks = Object.fromEntries([
  [campus, [12.82367, 80.0444]],
  ...Object.entries(stations).map(([name, point]) => [name + ' Railway Station', point]),
].map(([name, [lat, lng]]) => [name, { lat, lng }]))

export const categories = {
  food: { label: 'Food', query: 'Restaurants and mess food', types: ['restaurant', 'cafe', 'meal_takeaway'], icon: 'curry' },
  pharmacy: { label: 'Pharmacies', query: 'Pharmacy', types: ['pharmacy', 'drugstore'] },
  hospital: { label: 'Hospitals', query: 'Hospital', types: ['hospital'] },
  hotel: { label: 'Hotels', query: 'Hotels', types: ['hotel'] },
}

export function roomStart(room) {
  return room.publicLandmark?.trim()
    ? room.publicLandmark.trim() + ', ' + room.locality + ', Tamil Nadu'
    : room.locality + ' Railway Station'
}

export function pointFor(text) {
  if (Object.hasOwn(landmarks, text)) return landmarks[text]
  if (!/^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(text)) return null
  const [lat, lng] = text.split(',').map(Number)
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null
}

export function metres(a, b) {
  const rad = Math.PI / 180
  const half = (x) => Math.sin(x * rad / 2) ** 2
  const h = half(a.lat - b.lat) + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * half(a.lng - b.lng)
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function distance(value) {
  return value < 1000 ? Math.round(value) + ' m' : (value / 1000).toFixed(1) + ' km'
}

export function areaMap(point) {
  const { lat, lng } = point
  const box = [lng - .014, lat - .009, lng + .014, lat + .009].join(',')
  return 'https://www.openstreetmap.org/export/embed.html?' +
    new URLSearchParams({ bbox: box, layer: 'mapnik', marker: lat + ',' + lng })
}

export const searchUrl = (query) => 'https://www.google.com/maps/search/?' + new URLSearchParams({ api: '1', query })
export const directionsUrl = (origin, destination, mode) => 'https://www.google.com/maps/dir/?' +
  new URLSearchParams({ api: '1', origin, destination, travelmode: mode.toLowerCase() })

const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim()
export const configured = Boolean(key)
let ready

export async function loadMaps() {
  if (!ready) {
    ready = new Promise((resolve, reject) => {
      if (window.google?.maps?.importLibrary) return resolve()
      const script = document.createElement('script')
      const timer = setTimeout(() => reject(new Error('Map timed out')), 15000)
      window.pairadoxMapsLoaded = () => {
        clearTimeout(timer)
        resolve()
      }
      script.onerror = () => {
        clearTimeout(timer)
        reject(new Error('Map unavailable'))
      }
      // Place.isOpen is currently in the beta channel of Maps JavaScript.
      script.src = 'https://maps.googleapis.com/maps/api/js?' +
        new URLSearchParams({ key, v: 'beta', loading: 'async', language: 'en', region: 'IN', callback: 'pairadoxMapsLoaded' })
      document.head.appendChild(script)
    })
  }
  await ready
  return window.google.maps
}

export async function resolvePoint(maps, text, bias) {
  const known = pointFor(text)
  if (known) return { point: known, label: text }
  const { Place } = await maps.importLibrary('places')
  const { places } = await Place.searchByText({
    textQuery: text, locationBias: bias, fields: ['location', 'displayName', 'formattedAddress'], maxResultCount: 1,
  })
  const result = places[0]
  if (!result?.location) throw new Error('Unknown landmark')
  return { point: result.location.toJSON(), label: [result.displayName, result.formattedAddress].filter(Boolean).join(' · ') }
}

export async function findPlaces(maps, point, category) {
  const { Place, SearchNearbyRankPreference } = await maps.importLibrary('places')
  const { places } = await Place.searchNearby({
    locationRestriction: { center: point, radius: 5000 },
    includedTypes: categories[category].types,
    rankPreference: SearchNearbyRankPreference.DISTANCE,
    maxResultCount: 8,
    fields: ['id', 'displayName', 'location', 'formattedAddress', 'businessStatus', 'rating',
      'userRatingCount', 'regularOpeningHours', 'currentOpeningHours', 'utcOffsetMinutes', 'googleMapsURI'],
  })
  return places.filter(p => p.location && p.businessStatus !== 'CLOSED_PERMANENTLY')
    .map(place => ({ place, point: place.location.toJSON(), meters: metres(point, place.location.toJSON()) }))
    .sort((a, b) => a.meters - b.meters)
}

export async function routeBetween(maps, from, to, mode) {
  const { Route } = await maps.importLibrary('routes')
  const { routes } = await Route.computeRoutes({
    origin: from, destination: to, travelMode: mode,
    ...(mode === 'DRIVING' ? { routingPreference: 'TRAFFIC_AWARE' } : {}),
    fields: ['distanceMeters', 'durationMillis', 'path', 'warnings'],
  })
  if (!routes?.[0]?.path?.length) throw new Error('No route')
  return routes[0]
}

// Live Google Places photos (session memory only — never persisted to localStorage or DB).
export async function fetchPlacePhotos(maps, query, bias, maxPhotos = 3) {
  const { Place } = await maps.importLibrary('places')
  const { places } = await Place.searchByText({
    textQuery: query,
    ...(bias ? { locationBias: bias } : {}),
    fields: ['displayName', 'photos', 'googleMapsURI'],
    maxResultCount: 1,
  })
  const place = places?.[0]
  if (!place?.photos?.length) return []
  return place.photos.slice(0, maxPhotos).map((photo) => {
    const firstAuthor = photo.authorAttributions?.[0]
    return {
      src: photo.getURI({ maxWidth: 960, maxHeight: 600 }),
      attribution: firstAuthor?.displayName || 'Google Maps',
      attributionUrl: firstAuthor?.uri || place.googleMapsURI || '',
      googleMapsUrl: place.googleMapsURI || '',
    }
  }).filter((item) => Boolean(item.src))
}

