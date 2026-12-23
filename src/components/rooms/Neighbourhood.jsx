import { useLanguage } from '../../i18n/useLanguage'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpDown, Car, ChevronUp, ExternalLink, Footprints, GraduationCap, Hospital, Hotel, MapPin, Maximize2, Pill, RefreshCw, Route as RouteIcon } from 'lucide-react'
import {
  areaMap, campus, categories, configured, directionsUrl, distance, findPlaces, landmarks, loadMaps,
  metres, pointFor, resolvePoint, roomStart, routeBetween, searchUrl,
} from '../../services/roomMaps'

const symbols = { pharmacy: Pill, hospital: Hospital, hotel: Hotel }

function MapLink({ href, children, primary }) {
  return <a className={primary ? 'area-cta' : 'area-link'} href={href} target="_blank" rel="noopener noreferrer">
    {children} <ExternalLink size={14} />
  </a>
}

function MapCanvas({ start, result, onMarker, onReady, fail }) {
  const container = useRef(null)
  const instance = useRef(null)
  const onSelect = useRef(onMarker)
  useEffect(() => { onSelect.current = onMarker }, [onMarker])
  useEffect(() => {
    let disposed = false
    const authError = () => { if (!disposed) fail(true) }
    window.gm_authFailure = authError
    async function init() {
      const maps = await loadMaps()
      const [{ Map }, markers] = await Promise.all([maps.importLibrary('maps'), maps.importLibrary('marker')])
      if (disposed) return
      const map = new Map(container.current, {
        mapId: import.meta.env.VITE_GOOGLE_MAP_ID || 'DEMO_MAP_ID',
        center: start, zoom: 15, mapTypeControl: false, streetViewControl: false,
        gestureHandling: 'greedy', fullscreenControl: false,
      })
      instance.current = { maps, map, markers }
      onReady(maps)
    }
    init().catch(authError)
    return () => {
      disposed = true
      if (window.gm_authFailure === authError) delete window.gm_authFailure
    }
  }, [start, fail, onReady])

  useEffect(() => {
    if (!instance.current || !result) return
    const { maps, map, markers } = instance.current
    const bounds = new maps.LatLngBounds()
    const items = []
    function pin(position, title, glyph, index) {
      bounds.extend(position)
      const marker = new markers.AdvancedMarkerElement({ map, title, position })
      const icon = new markers.PinElement({ glyphText: glyph, background: index == null ? '#ff376d' : '#ffcc33',
        glyphColor: '#24141a', borderColor: '#24141a' })
      marker.replaceChildren(icon)
      if (index != null) marker.addListener('click', () => onSelect.current(index))
      items.push(marker)
    }
    pin(result.origin.point, result.origin.label, 'A')
    if (result.route) {
      result.route.path.forEach(p => bounds.extend(p))
      const line = new maps.Polyline({ map, path: result.route.path, strokeColor: '#c61150', strokeWeight: 5 })
      items.push(line)
      pin(result.end.point, result.end.label, 'B')
    }
    result.nearby?.forEach(({ point, place }, i) => pin(point, place.displayName, String(i + 1), i))
    if (items.length > 1) map.fitBounds(bounds, 46)
    else { map.setCenter(result.origin.point); map.setZoom(15) }
    return () => items.forEach(item => {
      if (item.setMap) item.setMap(null)
      else item.map = null
    })
  }, [result])

  return <div ref={container} className="area-map" aria-label="Google Maps" />
}

function PlaceReviews({ place }) {
  const { tr } = useLanguage()
  const [reviews, setReviews] = useState(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let active = true
    place.fetchFields({ fields: ['reviews'] }).then(() => {
      if (active) setReviews(place.reviews || [])
    }).catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [place])
  if (error) return <p>{tr("Reviews couldn’t load. Check Google Maps.")}</p>
  if (!reviews) return <p>{tr("Loading Google reviews…")}</p>
  if (!reviews.length) return <p>{tr("No Google reviews available.")}</p>
  return reviews.map((review, i) => {
    const author = review.authorAttribution
    return <blockquote key={i}>
      <div className="area-line"><a href={author?.uri} target="_blank" rel="noreferrer">
        {author?.photoURI && <img src={author.photoURI} alt="" width="22" height="22" />}
        {tr(author?.displayName || 'Google reviewer')}</a>
        <b>★ {review.rating} · {review.relativePublishTimeDescription}</b>
      </div>
      <p>{review.text}</p>
    </blockquote>
  })
}

function PlaceRow({ entry, index, selected, expand, go }) {
  const { tr } = useLanguage()
  const { place, meters } = entry
  const [open, setOpen] = useState(undefined)
  useEffect(() => {
    let active = true
    async function check() {
      let status
      try { status = await place.isOpen() } catch { status = undefined }
      if (active) setOpen(status)
    }
    check()
    const timer = setInterval(check, 60000)
    return () => { active = false; clearInterval(timer) }
  }, [place])
  const hours = place.currentOpeningHours?.weekdayDescriptions || place.regularOpeningHours?.weekdayDescriptions
  const closed = place.businessStatus === 'CLOSED_TEMPORARILY'
  return <article id={'place-' + index} className="area-place">
    <button className="place-toggle" aria-expanded={selected} onClick={expand}>
      <span className="pin-number">{index + 1}</span>
      <span><strong>{place.displayName}</strong>
        <small>{tr(closed ? 'Temporarily closed' : open == null ? 'Hours unknown' : open ? 'Open now' : 'Closed now')}
          {place.rating != null && <> · ★ {place.rating} ({tr(place.userRatingCount || 0)})</>}
        </small>
      </span>
      <b>{tr(distance(meters))}</b>
    </button>
    {selected && <div className="place-more">
      <p>{place.formattedAddress}</p>
      <div className="area-line">
        <button className="area-cta" onClick={go}><RouteIcon size={16} /> {tr("Get route")}</button>
        <MapLink href={place.googleMapsURI || searchUrl(place.displayName)}>{tr("Google Maps")}</MapLink>
      </div>
      <h4>{tr("Opening hours")}</h4>
      {hours?.length ? hours.map(day => <p key={day}>{day}</p>) : <p>{tr("Hours unavailable. Check with the venue.")}</p>}
      <h4>{tr("Google reviews")}</h4>
      <PlaceReviews place={place} />
    </div>}
    {place.attributions?.map((a, i) => <a key={i} href={a.providerURI} target="_blank" rel="noreferrer">{a.provider}</a>)}
  </article>
}

export function Neighbourhood({ room, mapView, setMapView, openMap }) {
  const { tr } = useLanguage()
  const original = roomStart(room)
  const anchor =
    room.coordinates?.lat != null && room.coordinates?.lng != null
      ? room.coordinates
      : (pointFor(roomStart({ locality: room.locality })) || landmarks[campus])
  const [from, setFrom] = useState(original)
  const [to, setTo] = useState(campus)
  const [mode, setMode] = useState('WALKING')
  const [category, setCategory] = useState('')
  const [visible, setVisible] = useState(false)
  const [maps, setMaps] = useState(null)
  const [failed, setFailed] = useState(false)
  const [result, setResult] = useState(null)
  const [pending, setPending] = useState(configured)
  const [error, setError] = useState(false)
  const [selected, setSelected] = useState(-1)
  const [request, setRequest] = useState(() => configured ? { start: original, end: campus, mode: 'WALKING', category: '' } : null)
  const panel = useRef(null)
  const live = configured && !failed
  const start = from.trim(), end = to.trim()
  const valid = !!start && !!(category || end)
  const knownA = pointFor(start), knownB = pointFor(end)
  const search = category ? searchUrl(categories[category].query + ' near ' + start) : directionsUrl(start, end, mode)
  const defaultTrip = { start: original, end: campus, mode: 'WALKING', category: '' }

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect() }
    })
    observer.observe(panel.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!maps || !request || !live) return
    let active = true
    async function run() {
      const origin = await resolvePoint(maps, request.start, anchor)
      if (!active) return
      const data = { origin }
      if (request.category) {
        data.nearby = await findPlaces(maps, origin.point, request.category)
      } else {
        data.end = request.place || await resolvePoint(maps, request.end, origin.point)
        if (!active) return
        data.route = await routeBetween(maps, origin.point, data.end.point, request.mode)
      }
      if (active) setResult(data)
    }
    run().catch(() => { if (active) setError(true) }).finally(() => { if (active) setPending(false) })
    return () => { active = false }
  }, [request, maps, anchor, live])

  function reset() {
    setResult(null); setRequest(null); setError(false); setPending(false); setSelected(-1)
  }
  function calculate(trip) {
    reset()
    if (!live) return
    setPending(true)
    setRequest(trip)
  }
  function changeCategory(next) {
    setCategory(next)
    if (!next) { setTo(campus); setFrom(original); calculate({ ...defaultTrip, mode }); return }
    if (!start) setFrom(original)
    calculate({ category: next, start: start || original })
  }
  function goToPlace({ point, place }) {
    const label = [place.displayName, place.formattedAddress].filter(Boolean).join(', ')
    setTo(label); setCategory('')
    calculate({ start, end: label, mode, place: { point, label } })
    if (mapView) setMapView('map')
    else panel.current.scrollIntoView({ block: 'start' })
  }
  function selectPin(i) {
    setSelected(i)
    if (mapView) setMapView('details')
    requestAnimationFrame(() => {
      document.getElementById('place-' + i)?.scrollIntoView({ block: 'nearest' })
    })
  }
  const mapCenter = knownA || anchor
  const showLive = (visible || mapView) && live
  const preview = mapView === 'map'
  const overview = live && result?.route ? tr(distance(result.route.distanceMeters)) + ' · ' +
    Math.ceil(result.route.durationMillis / 60000) + ' ' + tr('min') :
    category ? categories[category].label + ' nearby' : 'Map & commute'
  return <section className="area-panel" ref={panel} id="room-map" data-view={mapView}>
    {mapView && <div className="map-topbar">
      <button className="map-back" aria-label={tr("Back to room")} onClick={() => setMapView(null)}><ArrowLeft size={21} /></button>
      <h3>{tr(room.locality)}</h3>
      <button aria-expanded={!preview} onClick={() => setMapView(preview ? 'details' : 'map')}>
        {tr(preview ? 'Details' : 'Full map')} <Maximize2 size={15} />
      </button>
    </div>}
    <div className="trip-sheet">
    <h3><MapPin size={21} /> {tr("Around")} {tr(room.locality)}</h3>
    <p>{tr("Use a public landmark near the listing. The flat’s exact address stays private.")}</p>
    <div className="area-tabs">
      <button aria-pressed={!category && end === campus} onClick={() => changeCategory('')}><GraduationCap size={18} />{tr("SRM")}</button>
      {Object.entries(categories).map(([id, item]) => {
        const Icon = symbols[id]
        return <button key={id} aria-pressed={id === category} onClick={() => changeCategory(id)}>
          {Icon ? <Icon size={17} /> : <img src={'/stickers/' + item.icon + '.webp'} alt="" />}{tr(item.label)}
        </button>
      })}
    </div>
    <form onSubmit={e => {
      e.preventDefault()
      if (!valid) return
      if (live) calculate({ start, end, mode, category })
      else window.open(search, '_blank', 'noopener,noreferrer')
    }}>
      <div className="area-fields">
        <label>{tr("From")}<input list="public-landmarks" maxLength={150} value={from} required onChange={e => { reset(); setFrom(e.target.value) }} /></label>
        {!category && <>
          <button type="button" aria-label={tr("Swap route")} onClick={() => { reset(); setFrom(to); setTo(from) }}><ArrowUpDown size={18} /></button>
          <label>{tr("To")}<input list="public-landmarks" maxLength={200} value={to} placeholder={tr("Classroom block or destination")} required onChange={e => { reset(); setTo(e.target.value) }} /></label>
        </>}
        <datalist id="public-landmarks">{Object.keys(landmarks).map(name => <option key={name} value={name} />)}</datalist>
      </div>
      <div className="area-line">
        {!category && <div className="travel-switch">{[['WALKING', Footprints, 'Walk'], ['DRIVING', Car, 'Drive']].map(([id, Icon, label]) =>
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => { setMode(id); if (valid) calculate({ start, end, mode: id }) }}>
            <Icon size={16} />{tr(label)}
          </button>)}</div>}
        {live ? <button className="area-cta" disabled={!valid || pending} type="submit">
          {pending ? tr('Loading…') : result ? <><RefreshCw size={14} /> {tr("Refresh")}</> : tr(category ? 'Find nearby' : 'Calculate route')}
        </button> : valid && <MapLink href={search} primary>{tr(category ? 'Find ' + categories[category].label.toLowerCase() : 'Get directions')} {tr("in Google Maps")}</MapLink>}
      </div>
    </form>
    <div className="area-result" aria-live="polite">
      {live && !maps && <p>{tr("Loading Google Maps…")}</p>}
      {live && error && <p>{tr("Couldn’t get this result. Check the landmark or open Google Maps.")}</p>}
      {!category && !result?.route && knownA && knownB && <strong>{tr(distance(metres(knownA, knownB)))} {tr("straight line · travel distance varies")}</strong>}
      {!live && <p>{tr(failed ? 'Google Maps couldn’t load. ' : '')}{tr("Map pin shows")} {knownA ? tr(start) : tr(room.locality) + ' ' + tr('Railway Station')}{tr(". Open Google Maps for")} {tr(category ? 'nearby places, hours and reviews' : 'route distance and travel time')}.</p>}
      {live && result?.route && <>
        <strong>{tr(distance(result.route.distanceMeters))} {tr("· about")} {Math.ceil(result.route.durationMillis / 60000)} {tr("min")} {tr(mode === 'WALKING' ? 'on foot' : 'by car')}</strong>
        <p>{result.origin.label} → {result.end.label}</p>
        {result.route.warnings?.map(w => <small key={w}>{w}</small>)}
      </>}
      {live && valid && <MapLink href={search}>{tr("Open Google Maps")}</MapLink>}
    </div>
    <div className="map-pad">
      <div className="map-frame" inert={!preview}>
        {live ? showLive && <MapCanvas start={anchor} onReady={setMaps} fail={setFailed} result={result} onMarker={selectPin} /> :
          <iframe className="area-map" title={tr("Neighbourhood reference map")} loading="lazy" src={areaMap(mapCenter)} />}
      </div>
      {!preview && <button className="map-expand" onClick={mapView ? () => setMapView('map') : openMap} aria-label={tr("Open map full screen")}>
        <span><Maximize2 size={17} /> {tr("Expand map")}</span>
      </button>}
    </div>
    {live && result?.nearby && <>
      <p>{tr(result.nearby.length ? 'Closest first within 5 km of ' + result.origin.label + ' · straight-line distances. Tap for hours, reviews and routes.' : 'No places found within 5 km. Try another landmark.')}</p>
      {result.nearby.map((entry, i) => <PlaceRow key={entry.place.id} index={i} entry={entry}
        selected={selected === i} expand={() => setSelected(selected === i ? -1 : i)} go={() => goToPlace(entry)} />)}
    </>}
    {(category === 'pharmacy' || category === 'hospital') && <p>{tr("Hours can change. Confirm availability before travelling. In an emergency, call")} <a href="tel:112">112</a>.</p>}
    </div>
    {preview && <button className="map-peek" onClick={() => setMapView('details')}>
      <RouteIcon size={23} /><span><strong>{tr(overview)}</strong>
        <small>{category ? start : start + ' → ' + end}</small>
      </span><ChevronUp size={22} />
    </button>}
  </section>
}

