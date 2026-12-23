import { campus, configured, landmarks, loadMaps, metres, pointFor, resolvePoint } from './roomMaps'

export const srm = landmarks[campus]
export const essentials = {
  pharmacy: 'Pharmacies', hospital: 'Hospitals', restaurant: 'Restaurants',
  supermarket: 'Groceries', atm: 'ATMs', hotel: 'Hotels',
}

export function listingMapLink(value) {
  if (!value?.trim()) return null
  try {
    const url = new URL(value.trim())
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
    const { hostname, pathname, searchParams } = url
    const short = hostname === 'maps.app.goo.gl' ? pathname.match(/^\/([\w-]{4,100})\/?$/)
      : hostname === 'goo.gl' && pathname.match(/^\/maps\/([\w-]{4,100})\/?$/)
    if (short) return { url, code: short[1], legacy: hostname === 'goo.gl' }
    if (!/^(www\.|maps\.)?google\.(com|co\.in)$/.test(hostname)) return null
    if (!/^\/maps(?:\/|$)/.test(pathname) && !(hostname.startsWith('maps.') && pathname === '/')) return null
    const path = decodeURIComponent(pathname)
    const query = searchParams.get('destination') || searchParams.get('query') || searchParams.get('q') ||
      path.match(/\/(?:place|search)\/([^/]+)/)?.[1].replace(/\+/g, ' ') || ''
    // !3d/!4d identifies the selected pin. @ often describes a different camera centre.
    const pin = (path + (searchParams.get('data') || '')).match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)
    const center = path.match(/@(-?[\d.]+),(-?[\d.]+)/)
    const point = pointFor(query) || (pin && pointFor(pin.slice(1).join(','))) ||
      (!query && (pointFor(searchParams.get('ll') || '') || (center && pointFor(center.slice(1).join(',')))))
    return point || query ? { url, point, query } : null
  } catch {
    return null
  }
}

export async function locateListing(link, coordinates, signal) {
  if (!link) return null
  if (link.code) {
    const response = await fetch('/api/maps-link?code=' + link.code + (link.legacy ? '&legacy=1' : ''), { signal })
    if (!response.ok) throw new Error('Cannot expand pin')
    link = listingMapLink((await response.json()).url)
  }
  if (link?.point) return link.point
  if (!link?.query) return null
  // Imported listings may already have coordinates for their named Google place.
  if (coordinates) {
    const saved = pointFor(coordinates.lat + ',' + coordinates.lng)
    if (saved) return saved
  }
  if (configured) {
    const result = await resolvePoint(await loadMaps(), link.query, srm)
    return result.point
  }
  // For named shares without coordinates, accept only a local, named match.
  const params = new URLSearchParams({ q: link.query, lat: srm.lat, lon: srm.lng, limit: 3 })
  const response = await fetch('https://photon.komoot.io/api/?' + params, { signal })
  if (!response.ok) return null
  for (const feature of (await response.json()).features) {
    const name = feature.properties.name?.toLowerCase()
    const [lng, lat] = feature.geometry.coordinates
    if (name && name.length >= 4 && link.query.toLowerCase().startsWith(name) && metres(srm, { lat, lng }) < 35000) {
      return { lat, lng, name: feature.properties.name }
    }
  }
  return null
}

export async function nearbyEssentials(point, signal) {
  const around = '(around:2000,' + point.lat + ',' + point.lng + ')'
  const query = '[out:json][timeout:10];(' +
    'nwr["amenity"~"^(pharmacy|hospital|restaurant|atm)$"]' + around + ';' +
    'nwr["shop"~"^(supermarket|convenience|chemist)$"]' + around + ';' +
    'nwr["tourism"="hotel"]' + around + ';);out center;'
  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST', body: new URLSearchParams({ data: query }), signal,
  })
  if (!response.ok) throw new Error('Places unavailable')
  const data = await response.json()
  if (data.remark || !Array.isArray(data.elements)) throw new Error('Incomplete results')
  const nearest = {}
  for (const item of data.elements) {
    const tags = item.tags || {}
    const type = tags.amenity in essentials ? tags.amenity : tags.tourism === 'hotel' ? 'hotel'
      : tags.shop === 'chemist' ? 'pharmacy' : 'supermarket'
    const location = item.center || item
    const meters = metres(point, { lat: location.lat, lng: location.lon })
    if (!(meters <= 2000) || nearest[type]?.meters <= meters) continue
    nearest[type] = { meters, name: tags['name:en'] || tags.name, position: location.lat + ',' + location.lon }
  }
  return nearest
}
