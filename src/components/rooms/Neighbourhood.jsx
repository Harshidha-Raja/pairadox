import { useEffect, useState } from 'react'
import { Banknote, ExternalLink, GraduationCap, Hospital, Hotel, MapPin, Pill, ShoppingBasket, Utensils } from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage'
import { directionsUrl, distance, metres, searchUrl } from '../../services/roomMaps'
import { essentials, listingMapLink, locateListing, nearbyEssentials, srm } from '../../services/listingMap'

const icons = { pharmacy: Pill, hospital: Hospital, restaurant: Utensils, supermarket: ShoppingBasket, atm: Banknote, hotel: Hotel }

function Link({ href, children, className }) {
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer">
    {children}<ExternalLink size={14} aria-hidden="true" />
  </a>
}

function PinSummary({ link, coordinates }) {
  const { tr } = useLanguage()
  const [point, setPoint] = useState()
  const [places, setPlaces] = useState()
  const [attempt, retry] = useState(0)
  const href = link.url.href
  const lat = coordinates?.lat
  const lng = coordinates?.lng

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 18000)
    async function lookup() {
      const pin = await locateListing(listingMapLink(href), { lat, lng }, controller.signal).catch(() => null)
      if (!active) return
      setPoint(pin)
      if (pin) {
        const results = await nearbyEssentials(pin, controller.signal).catch(() => null)
        if (active) setPlaces(results)
      }
      clearTimeout(timeout)
    }
    lookup()
    return () => { active = false; clearTimeout(timeout); controller.abort() }
  }, [href, lat, lng, attempt])

  const origin = point && point.lat + ',' + point.lng
  return <>
    <div className="pin-campus">
      <GraduationCap size={26} />
      <div aria-live="polite">
        <b>{tr('SRM Kattankulathur')}</b>
        <p>{point ? distance(metres(point, srm)) + ' · ' + tr('Straight-line distance')
          : point === null ? tr('Could not locate this link. Try sharing a dropped pin.') : tr('Finding the pin…')}</p>
        {point?.name && <small>{point.name}</small>}
      </div>
      {point && <Link className="area-cta" href={directionsUrl(origin, srm.lat + ',' + srm.lng, 'walking')}>{tr('Directions')}</Link>}
    </div>
    {point && <>
      <b>{tr('Nearby essentials within 2 km')}</b>
      {places === undefined ? <p role="status">{tr('Checking nearby places…')}</p> : <>
        {places === null && <p role="status">{tr('Nearby data unavailable. Use the links to check Google Maps.')}</p>}
        <div className="pin-grid">
          {Object.entries(essentials).map(([id, label]) => {
            const Icon = icons[id]
            const place = places?.[id]
            return <Link key={id} className="pin-place" href={place
              ? directionsUrl(origin, place.position, 'walking') : searchUrl(label + ' near ' + origin)}>
              <Icon size={19} />
              <span><b>{tr(label)}</b>
                <small>{place ? [place.name, distance(place.meters)].filter(Boolean).join(' · ')
                  : tr(places ? 'None mapped nearby' : 'Check Google Maps')}</small>
              </span>
            </Link>
          })}
        </div>
      </>}
      <small>{tr('Distances are straight lines from the shared location.')} © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></small>
    </>}
    {(point === null || places === null) && <button type="button" className="area-link justify-self-start" onClick={() => {
      setPoint(undefined)
      setPlaces(undefined)
      retry(n => n + 1)
    }}>{tr('Retry')}</button>}
  </>
}

export function Neighbourhood({ room }) {
  const { tr } = useLanguage()
  const link = listingMapLink(room.googleMapsUrl)
  return <section id="room-map" className="area-panel">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3><MapPin size={21} />{tr('Location & essentials')}</h3>
      {link && <Link className="area-link" href={link.url.href}>{tr('Open in Google Maps')}</Link>}
    </div>
    {room.areaNote && <p>{room.areaNote}</p>}
    {link ? <PinSummary link={link} coordinates={room.coordinates} /> :
      <p className="pin-campus">{tr(room.googleMapsUrl?.trim()
        ? 'Invalid Google Maps link. Ask the poster to update it.'
        : 'No Google Maps link submitted. SRM distance and nearby places are unavailable.')}</p>}
  </section>
}

