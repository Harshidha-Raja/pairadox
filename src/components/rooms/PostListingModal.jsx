import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowLeft, ArrowRight, Check, ExternalLink, ImagePlus, Loader2, MapPin, X } from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'
import { listingMapLink } from '../../services/listingMap'
import { pointFor } from '../../services/roomMaps'
import { LOCALITIES } from '../../data/quizQuestions'
import { resolveRoomPhoto } from '../../assets/rooms'
import {
  createListing,
  fetchBuildingSuggestions,
  getFriendlyListingError,
  getListingPhotoUrl,
  updateListing,
  uploadListingPhoto,
} from '../../lib/listings'
import { Modal } from '../ui/Modal'
import {
  AVAILABILITY_OPTIONS,
  getSharingTypeLabel,
  PREFERRED_YEAR_OPTIONS,
  SHARING_TYPE_OPTIONS,
} from './listingUtils'

const MAX_PHOTOS = 6
const MAX_NOTE_LEN = 280
const MAX_DESC_LEN = 600
const OTHER_LOCALITY = '__other__'

// Matches @handles/emails and phone numbers (7+ digits with optional separators).
const HANDLE_RE = /@[a-zA-Z0-9._-]+/
const PHONE_RE = /(?:\+?\d[\d\s().-]{6,}\d)/

const GENDER_CHIPS = [
  { value: 'Bachelors', label: 'Any / Co-ed' },
  { value: 'Female', label: 'Girls only' },
  { value: 'Male', label: 'Boys only' },
]

function validateFreeText(value, maxLen, fieldLabel) {
  const text = String(value || '')
  if (text.length > maxLen) {
    return `${fieldLabel} must be ${maxLen} characters or fewer.`
  }
  if (HANDLE_RE.test(text)) {
    return `Please remove @handles or email addresses from ${fieldLabel.toLowerCase()}. Students connect safely in chat.`
  }
  const matches = text.match(PHONE_RE)
  if (matches && matches.some((chunk) => chunk.replace(/\D/g, '').length >= 7)) {
    return `Please remove phone numbers from ${fieldLabel.toLowerCase()}. Contact unlocks after both students accept.`
  }
  return null
}

function buildAutoTitle(form) {
  const sharing = getSharingTypeLabel(form.sharingType) || 'Shared room'
  const bldg = form.buildingName.trim()
  if (bldg) return `${bldg} — ${sharing}`.slice(0, 120)
  const area = form.locality === OTHER_LOCALITY ? form.customLocality.trim() : form.locality
  return `${sharing} in ${area || 'Kattankulathur'}`.slice(0, 120)
}

function toStoragePath(value) {
  if (!value || typeof value !== 'string') return ''
  const marker = '/object/public/listing-photos/'
  const idx = value.indexOf(marker)
  return idx >= 0 ? value.slice(idx + marker.length) : value
}

function sharingToRoomType(sharingType) {
  if (sharingType === 'single') return 'Single Private'
  if (sharingType === 'two_sharing') return 'Twin Sharing'
  if (sharingType === 'three_sharing') return 'Triple Sharing'
  if (sharingType === 'full_flat') return '2BHK Shared Flat'
  return 'Twin Sharing'
}

function listingLocation(input) {
  const value = input.trim()
  const coords = /^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(value) && pointFor(value)
  return coords ? { point: coords } : listingMapLink(value)
}

function buildInitialForm(editingRoom) {
  if (!editingRoom) {
    return {
      buildingName: '',
      locality: LOCALITIES[0],
      customLocality: '',
      publicLandmark: '',
      mapsLink: '',
      sharingType: 'two_sharing',
      availableBeds: 1,
      monthlyRent: '',
      deposit: '',
      brokeragePerPerson: '',
      availabilityLabel: 'immediate',
      moveInAvailable: '',
      preferredYear: 'Any year',
      genderPolicy: 'Bachelors',
      flatmateNote: '',
      title: '',
      titleEdited: false,
      description: '',
      imagePaths: [],
    }
  }

  const existingCoords =
    editingRoom.coordinates?.lat != null && editingRoom.coordinates?.lng != null
      ? `${editingRoom.coordinates.lat},${editingRoom.coordinates.lng}`
      : ''
  const isKnownLocality = LOCALITIES.includes(editingRoom.locality)

  return {
    buildingName: editingRoom.buildingName || '',
    locality: isKnownLocality ? editingRoom.locality : OTHER_LOCALITY,
    customLocality: isKnownLocality ? '' : (editingRoom.locality || ''),
    publicLandmark: editingRoom.publicLandmark || '',
    mapsLink: editingRoom.googleMapsUrl || existingCoords,
    sharingType: editingRoom.sharingType || 'two_sharing',
    availableBeds: editingRoom.availableBeds ?? 1,
    monthlyRent: editingRoom.monthlyRent ?? '',
    deposit: editingRoom.deposit ?? '',
    brokeragePerPerson: editingRoom.brokeragePerPerson ?? '',
    availabilityLabel: editingRoom.availabilityLabel || 'immediate',
    moveInAvailable: editingRoom.moveInAvailable || '',
    preferredYear: editingRoom.preferredYear || 'Any year',
    genderPolicy: editingRoom.genderPolicy || 'Bachelors',
    flatmateNote: editingRoom.houseRules?.flatmateNote || '',
    title: editingRoom.title || '',
    titleEdited: true,
    description: editingRoom.description || '',
    imagePaths: (editingRoom.imageSlots || []).map(toStoragePath).filter(Boolean).slice(0, MAX_PHOTOS),
  }
}

const STEPS = [
  { id: 1, label: 'Basics' },
  { id: 2, label: 'Money & rules' },
  { id: 3, label: 'Photos & share' },
]

function PostListingForm({ editingRoom, onClose, onSaved }) {
  const { tr } = useLanguage()
  const { user } = useAuth()
  const { showToast } = useApp()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState(() => buildInitialForm(editingRoom))
  const [buildings, setBuildings] = useState([])
  const [uploadProgress, setUploadProgress] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const uploading = Boolean(uploadProgress)
  const effectiveTitle = form.titleEdited && form.title.trim()
    ? form.title
    : buildAutoTitle(form)

  useEffect(() => {
    let active = true
    fetchBuildingSuggestions().then((list) => {
      if (active) setBuildings(list)
    })
    return () => { active = false }
  }, [])

  const rentNumCheck = Number(form.monthlyRent) || 0
  const depositNumCheck = Number(form.deposit) || 0
  const brokerageNumCheck = Number(form.brokeragePerPerson) || 0
  const looksLikeTotal =
    rentNumCheck > 30000 || depositNumCheck > 100000 || brokerageNumCheck > 30000

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length) return
    if (!user?.id) {
      const msg = tr('Please sign in to upload photos.')
      setFormError(msg)
      showToast(msg, 'warning')
      return
    }
    const remaining = MAX_PHOTOS - form.imagePaths.length
    if (remaining <= 0) {
      const msg = tr(`You can upload up to ${MAX_PHOTOS} photos.`)
      setFormError(msg)
      showToast(msg, 'warning')
      return
    }

    const queue = files.slice(0, remaining)
    setFormError('')
    setUploadProgress({ done: 0, total: queue.length })
    const added = []

    for (let i = 0; i < queue.length; i += 1) {
      const { path, error } = await uploadListingPhoto({ file: queue[i], userId: user.id })
      setUploadProgress({ done: i + 1, total: queue.length })
      if (error) {
        const msg = getFriendlyListingError(error)
        setFormError(msg)
        showToast(msg, 'warning')
        continue
      }
      if (path) added.push(path)
    }

    setUploadProgress(null)
    if (added.length) {
      setForm((prev) => ({
        ...prev,
        imagePaths: [...prev.imagePaths, ...added].slice(0, MAX_PHOTOS),
      }))
    }
  }

  const validateStep = (targetStep) => {
    if (targetStep === 1) {
      if (form.locality === OTHER_LOCALITY) {
        const areaText = form.customLocality.trim()
        if (areaText.length < 2) {
          return tr('Enter your area / location name (at least 2 characters).')
        }
        const areaErr = validateFreeText(areaText, 80, 'Location')
        if (areaErr) return tr(areaErr)
      }
      const vacancies = Number(form.availableBeds)
      if (!Number.isInteger(vacancies) || vacancies < 0 || vacancies > 8) {
        return tr('Enter open vacancies between 0 and 8.')
      }
      if (form.buildingName.trim()) {
        const bErr = validateFreeText(form.buildingName, 100, 'Building name')
        if (bErr) return tr(bErr)
      }
    }
    if (targetStep === 2) {
      const rentNum = Number(form.monthlyRent)
      if (!Number.isFinite(rentNum) || rentNum <= 0) {
        return tr('Enter a valid rent per person.')
      }
      if (form.availabilityLabel === 'custom' && !form.moveInAvailable) {
        return tr('Pick an available-from date for custom availability.')
      }
      const noteErr = validateFreeText(form.flatmateNote, MAX_NOTE_LEN, 'Flatmate note')
      if (noteErr) return tr(noteErr)
    }
    if (targetStep === 3) {
      if (form.mapsLink.trim() && !listingLocation(form.mapsLink)) {
        return tr('Paste a Google Maps link to a place or dropped pin.')
      }
      const titleErr = validateFreeText(effectiveTitle, 120, 'Title')
      if (titleErr) return tr(titleErr)
      if (effectiveTitle.trim().length < 2) return tr('Enter a title (at least 2 characters).')
      const descErr = validateFreeText(form.description, MAX_DESC_LEN, 'Description')
      if (descErr) return tr(descErr)
      if (form.publicLandmark.trim()) {
        const lmErr = validateFreeText(form.publicLandmark, 140, 'Landmark')
        if (lmErr) return tr(lmErr)
      }
    }
    return null
  }

  const goNext = () => {
    const err = validateStep(step)
    if (err) {
      setFormError(err)
      showToast(err, 'warning')
      return
    }
    setFormError('')
    setStep((s) => Math.min(3, s + 1))
  }

  const handleFormSubmit = (e) => {
    e.preventDefault()
    // Never auto-publish on Enter or step transitions; publishing happens only from the Step 3 button.
    if (step < 3) goNext()
  }

  const handlePublish = async () => {
    if (saving || uploading || step !== 3) return

    for (const s of [1, 2, 3]) {
      const err = validateStep(s)
      if (err) {
        setStep(s)
        setFormError(err)
        showToast(err, 'warning')
        return
      }
    }

    if (!user?.id) {
      const msg = tr('Please sign in to post a room.')
      setFormError(msg)
      showToast(msg, 'warning')
      return
    }

    const availableBeds = Math.max(0, Math.round(Number(form.availableBeds)))
    const rentNum = Math.round(Number(form.monthlyRent))
    const totalBeds =
      form.sharingType === 'single'
        ? Math.max(1, availableBeds)
        : form.sharingType === 'two_sharing'
          ? Math.max(2, availableBeds)
          : form.sharingType === 'three_sharing'
            ? Math.max(3, availableBeds)
            : Math.max(2, availableBeds)

    const pin = listingLocation(form.mapsLink)
    const mapsUrl = pin?.url?.href || null
    const changedPin = form.mapsLink.trim() !== (editingRoom?.googleMapsUrl || '').trim()
    const parsedCoords = pin?.point || (!changedPin ? editingRoom?.coordinates : null)
    const resolvedLocality = form.locality === OTHER_LOCALITY
      ? form.customLocality.trim()
      : form.locality
    const landmarkText = form.publicLandmark.trim() || form.buildingName.trim() || null

    // owner_id is always the logged-in user (enforced here and by DB trigger).
    const payload = {
      title: effectiveTitle.trim(),
      building_name: form.buildingName.trim() || null,
      sharing_type: form.sharingType,
      availability_label: form.availabilityLabel,
      preferred_year: form.preferredYear === 'Any year' ? null : form.preferredYear,
      brokerage_per_person:
        form.brokeragePerPerson !== '' ? Math.max(0, Math.round(Number(form.brokeragePerPerson))) : null,
      property_type: 'Shared Room',
      locality: resolvedLocality,
      public_landmark: landmarkText,
      google_maps_url: mapsUrl,
      ...(editingRoom && changedPin ? { distance_km: null, commute_mins: null } : {}),
      lat: parsedCoords?.lat ?? null,
      lng: parsedCoords?.lng ?? null,
      area_note: landmarkText
        ? `${landmarkText}, ${resolvedLocality}`
        : `${resolvedLocality} (general area)`,
      room_type: sharingToRoomType(form.sharingType),
      total_beds: totalBeds,
      available_beds: availableBeds,
      rent_type: 'fixed',
      monthly_rent: rentNum,
      deposit: form.deposit !== '' ? Math.max(0, Math.round(Number(form.deposit))) : null,
      gender_policy: form.genderPolicy,
      move_in_available: form.availabilityLabel === 'custom' ? form.moveInAvailable || null : null,
      house_rules: {
        ...(editingRoom?.houseRules || {}),
        flatmateNote: form.flatmateNote.trim() || null,
      },
      description: form.description.trim() || null,
      image_paths: form.imagePaths.slice(0, MAX_PHOTOS),
      last_confirmed_at: new Date().toISOString(),
      status: availableBeds === 0 ? 'filled' : editingRoom?.status === 'filled' ? 'active' : editingRoom?.status || 'active',
    }

    setSaving(true)
    setFormError('')
    const res = editingRoom?.id
      ? await updateListing(editingRoom.id, payload)
      : await createListing(payload, user.id)
    setSaving(false)

    if (res.error || !res.data) {
      const msg = getFriendlyListingError(res.error)
      setFormError(msg)
      showToast(msg, 'warning')
      return
    }

    showToast(editingRoom?.id ? 'Vacancy updated.' : 'Your vacancy is now live!', 'success')
    onSaved?.(res.data)
    onClose?.()
  }

  const resolvedArea = form.locality === OTHER_LOCALITY ? form.customLocality.trim() : form.locality
  const mapsQuery = [form.publicLandmark.trim() || form.buildingName.trim(), resolvedArea, 'Tamil Nadu'].filter(Boolean).join(', ')
  const mapsPreviewUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`
  const detectedCoords = listingLocation(form.mapsLink)?.point

  return (
    <form onSubmit={handleFormSubmit} className="space-y-5">
      {/* Stepper */}
      <div className="grid grid-cols-3 gap-2" role="tablist" aria-label={tr('Post a room steps')}>
        {STEPS.map((s) => {
          const active = step === s.id
          const done = step > s.id
          return (
            <button
              key={s.id}
              type="button"
              disabled={saving || uploading}
              onClick={() => {
                if (s.id <= step) {
                  setFormError('')
                  setStep(s.id)
                } else if (s.id === step + 1) {
                  goNext()
                }
              }}
              aria-current={active ? 'step' : undefined}
              className="flex flex-col sm:flex-row items-center justify-center gap-1.5 px-2 py-2.5 min-h-[44px] rounded-2xl text-[13px] font-bold border-2 cursor-pointer"
              style={
                active
                  ? { background: 'var(--pink)', borderColor: 'var(--ink)', color: 'var(--ink)' }
                  : done
                    ? { background: 'var(--pink-soft)', borderColor: 'var(--pink)', color: 'var(--text)' }
                    : { background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text-muted)' }
              }
            >
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0"
                style={
                  done
                    ? { background: 'var(--pink)', color: 'var(--ink)' }
                    : active
                      ? { background: 'var(--ink)', color: 'var(--cream)' }
                      : { background: 'var(--surface)', color: 'var(--text-muted)' }
                }
              >
                {done ? <Check size={12} strokeWidth={3} /> : s.id}
              </span>
              <span className="truncate">{tr(s.label)}</span>
            </button>
          )
        })}
      </div>

      {formError && (
        <p
          role="alert"
          className="rounded-xl border-2 px-3.5 py-2.5 text-[13px] font-bold"
          style={{
            background: 'var(--pink-soft)',
            borderColor: 'var(--pink-deep)',
            color: 'var(--text)',
          }}
        >
          {formError}
        </p>
      )}

      {/* Step 1: Basics */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="vr-building" className="block text-[13px] font-bold mb-1">
                {tr('Building / hostel / apartment name')}
              </label>
              <input
                id="vr-building"
                list="srm-building-suggestions"
                maxLength={100}
                value={form.buildingName}
                onChange={(e) => setForm({ ...form, buildingName: e.target.value })}
                placeholder={tr('e.g. Estancia Tower 2, Abode Valley, Greenpark')}
                className="room-input w-full"
              />
              <datalist id="srm-building-suggestions">
                {buildings.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="vr-locality" className="block text-[13px] font-bold mb-1">{tr('Area')} *</label>
              <select
                id="vr-locality"
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                className="room-input w-full"
              >
                {LOCALITIES.map((l) => <option key={l} value={l}>{tr(l)}</option>)}
                <option value={OTHER_LOCALITY}>{tr('Other (type location)')}</option>
              </select>
            </div>

            {form.locality === OTHER_LOCALITY && (
              <div className="sm:col-span-2">
                <label htmlFor="vr-custom-locality" className="block text-[13px] font-bold mb-1">
                  {tr('Enter area / location')} *
                </label>
                <input
                  id="vr-custom-locality"
                  maxLength={80}
                  value={form.customLocality}
                  onChange={(e) => setForm({ ...form, customLocality: e.target.value })}
                  placeholder={tr('e.g. Maraimalai Nagar, Tambaram, Singaperumal Koil')}
                  className="room-input w-full"
                />
              </div>
            )}

            <div>
              <label htmlFor="vr-vacancies" className="block text-[13px] font-bold mb-1">{tr('Vacancies left')} *</label>
              <input
                id="vr-vacancies"
                type="number"
                min={0}
                max={8}
                value={form.availableBeds}
                onChange={(e) => setForm({ ...form, availableBeds: e.target.value })}
                className="room-input w-full"
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[13px] font-bold">{tr('Sharing type')} *</p>
            <div className="flex flex-wrap gap-2">
              {SHARING_TYPE_OPTIONS.map((opt) => {
                const on = form.sharingType === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setForm({ ...form, sharingType: opt.value })}
                    className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${on ? 'is-on' : ''}`}
                  >
                    {on && <Check size={14} />}
                    {tr(opt.label)}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Money per person & shifting rules */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="vr-rent" className="block text-[13px] font-bold mb-1">
                {tr('Rent per person (₹)')} *
              </label>
              <input
                id="vr-rent"
                type="number"
                min={500}
                value={form.monthlyRent}
                onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })}
                placeholder="6500"
                className="room-input w-full"
              />
            </div>

            <div>
              <label htmlFor="vr-deposit" className="block text-[13px] font-bold mb-1">
                {tr('Deposit per person (₹)')}
              </label>
              <input
                id="vr-deposit"
                type="number"
                min={0}
                value={form.deposit}
                onChange={(e) => setForm({ ...form, deposit: e.target.value })}
                placeholder="Optional"
                className="room-input w-full"
              />
            </div>

            <div>
              <label htmlFor="vr-brokerage" className="block text-[13px] font-bold mb-1">
                {tr('Brokerage per person (₹)')}
              </label>
              <input
                id="vr-brokerage"
                type="number"
                min={0}
                value={form.brokeragePerPerson}
                onChange={(e) => setForm({ ...form, brokeragePerPerson: e.target.value })}
                placeholder="0 or blank"
                className="room-input w-full"
              />
            </div>
          </div>

          {looksLikeTotal && (
            <div
              role="status"
              className="rounded-xl border-2 px-3.5 py-2.5 text-[13px] font-bold flex items-start gap-2"
              style={{
                background: 'color-mix(in srgb, var(--yellow) 24%, var(--cream))',
                borderColor: 'var(--yellow)',
                color: 'var(--ink)',
              }}
            >
              <AlertTriangle size={17} className="shrink-0 mt-0.5" />
              <span>
                {tr('Double-check: enter each person’s share, not the total flat rent/deposit/brokerage.')}
              </span>
            </div>
          )}

          {/* Availability chips */}
          <div className="space-y-2">
            <p className="text-[13px] font-bold">{tr('Shifting / availability')}</p>
            <div className="flex flex-wrap gap-2">
              {AVAILABILITY_OPTIONS.map((opt) => {
                const on = form.availabilityLabel === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setForm({ ...form, availabilityLabel: opt.value })}
                    className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${on ? 'is-on' : ''}`}
                  >
                    {on && <Check size={14} />}
                    {tr(opt.label)}
                  </button>
                )
              })}
            </div>
            {form.availabilityLabel === 'custom' && (
              <input
                id="vr-custom-date"
                type="date"
                aria-label={tr('Custom available date')}
                value={form.moveInAvailable}
                onChange={(e) => setForm({ ...form, moveInAvailable: e.target.value })}
                className="room-input w-full sm:w-auto mt-1"
              />
            )}
          </div>

          {/* Gender chips */}
          <div className="space-y-2">
            <p className="text-[13px] font-bold">{tr('Gender preference')}</p>
            <div className="flex flex-wrap gap-2">
              {GENDER_CHIPS.map((opt) => {
                const on = form.genderPolicy === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setForm({ ...form, genderPolicy: opt.value })}
                    className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${on ? 'is-on' : ''}`}
                  >
                    {on && <Check size={14} />}
                    {tr(opt.label)}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Preferred year chips */}
          <div className="space-y-2">
            <p className="text-[13px] font-bold">{tr('Preferred year')}</p>
            <div className="flex flex-wrap gap-2">
              {PREFERRED_YEAR_OPTIONS.map((yr) => {
                const on = form.preferredYear === yr
                return (
                  <button
                    key={yr}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setForm({ ...form, preferredYear: yr })}
                    className={`chip min-h-[44px] px-3.5 text-[13px] cursor-pointer ${on ? 'is-on' : ''}`}
                  >
                    {on && <Check size={14} />}
                    {tr(yr)}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="vr-note" className="text-[13px] font-bold">{tr('Flatmate note')}</label>
              <span className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                {form.flatmateNote.length}/{MAX_NOTE_LEN}
              </span>
            </div>
            <textarea
              id="vr-note"
              rows={2}
              maxLength={MAX_NOTE_LEN}
              value={form.flatmateNote}
              onChange={(e) => setForm({ ...form, flatmateNote: e.target.value })}
              placeholder={tr('Quick vibe note (no phone numbers or @handles)...')}
              className="room-input w-full py-2.5 resize-none"
            />
          </div>
        </div>
      )}

      {/* Step 3: Photos & details */}
      {step === 3 && (
        <div className="space-y-4">
          <div>
            <label htmlFor="vr-title" className="block text-[13px] font-bold mb-1">
              {tr('Title (auto-generated, editable)')} *
            </label>
            <input
              id="vr-title"
              maxLength={120}
              value={effectiveTitle}
              onChange={(e) => setForm({ ...form, title: e.target.value, titleEdited: true })}
              className="room-input w-full"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <label className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer">
                {uploading ? <Loader2 size={17} className="animate-spin" /> : <ImagePlus size={17} style={{ color: 'var(--pink)' }} />}
                {uploading ? tr(`Uploading ${uploadProgress.done}/${uploadProgress.total}…`) : tr('Upload photos')}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploading || form.imagePaths.length >= MAX_PHOTOS}
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>
              <span className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                {form.imagePaths.length}/{MAX_PHOTOS} · JPEG, PNG, WebP (max 5 MB)
              </span>
            </div>

            {uploading && (
              <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
                <div
                  className="h-full transition-all duration-200"
                  style={{
                    width: `${Math.round((uploadProgress.done / uploadProgress.total) * 100)}%`,
                    background: 'var(--pink)',
                  }}
                />
              </div>
            )}

            {form.imagePaths.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.imagePaths.map((path, idx) => (
                  <div
                    key={`${path}-${idx}`}
                    className="relative w-24 h-18 rounded-xl overflow-hidden border-2"
                    style={{ borderColor: 'var(--line)' }}
                  >
                    <img
                      src={resolveRoomPhoto(getListingPhotoUrl(path))}
                      alt={tr(`Preview ${idx + 1}`)}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          imagePaths: prev.imagePaths.filter((_, i) => i !== idx),
                        }))
                      }
                      className="absolute top-1 right-1 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
                      style={{ background: 'var(--ink)', color: 'var(--cream)' }}
                      aria-label={tr('Remove photo')}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Public landmark & Google Maps location */}
          <div className="rounded-2xl border-2 p-3.5 space-y-3" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13px] font-bold flex items-center gap-1.5" style={{ color: 'var(--text)' }}>
                <MapPin size={16} style={{ color: 'var(--pink)' }} />
                {tr('Location on Google Maps')}
              </p>
              <a
                href={mapsPreviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
                style={{ color: 'var(--pink)' }}
              >
                {tr('Find on Google Maps')}
                <ExternalLink size={13} />
              </a>
            </div>
            <div>
              <label htmlFor="vr-landmark" className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                {tr('Nearby public landmark (shown on map — keep flat number private)')}
              </label>
              <input
                id="vr-landmark"
                maxLength={140}
                value={form.publicLandmark}
                onChange={(e) => setForm({ ...form, publicLandmark: e.target.value })}
                placeholder={tr('e.g. Abode Valley main gate, Potheri')}
                className="room-input w-full"
              />
            </div>
            <div>
              <label htmlFor="vr-maps-link" className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                {tr('Optional: paste Google Maps link or lat,lng coordinates')}
              </label>
              <input
                id="vr-maps-link"
                maxLength={4096}
                aria-describedby="vr-map-tip"
                value={form.mapsLink}
                onChange={(e) => setForm({ ...form, mapsLink: e.target.value })}
                placeholder={tr('e.g. https://www.google.com/maps/@12.8236,80.0444,17z')}
                className="room-input w-full"
              />
              <p id="vr-map-tip" className="text-xs mt-1.5">{tr('Anyone viewing the listing can open this pin. Share a public landmark near the building, not your door.')}</p>
              {detectedCoords && (
                <p className="text-[11px] font-bold mt-1" style={{ color: 'var(--pink)' }}>
                  {tr('Pin detected:')} {detectedCoords.lat.toFixed(4)}, {detectedCoords.lng.toFixed(4)}
                </p>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="vr-desc" className="text-[13px] font-bold">{tr('Description')}</label>
              <span className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                {form.description.length}/{MAX_DESC_LEN}
              </span>
            </div>
            <textarea
              id="vr-desc"
              rows={3}
              maxLength={MAX_DESC_LEN}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder={tr('Quick details on bills, AC, and house vibe. No phone numbers or @handles.')}
              className="room-input w-full py-2.5 resize-none"
            />
          </div>

          <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            {tr('No phone numbers needed — students connect with you via Pairadox chat.')}
          </p>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between gap-2.5 pt-2 border-t-2" style={{ borderColor: 'var(--line)' }}>
        {step > 1 ? (
          <button
            type="button"
            disabled={saving || uploading}
            onClick={() => {
              setFormError('')
              setStep((s) => s - 1)
            }}
            className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
          >
            <ArrowLeft size={16} />
            {tr('Back')}
          </button>
        ) : (
          <button
            type="button"
            disabled={saving || uploading}
            onClick={onClose}
            className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
          >
            {tr('Cancel')}
          </button>
        )}

        {step < 3 ? (
          <button
            key="wizard-next"
            type="button"
            disabled={saving || uploading}
            onClick={goNext}
            className="btn-seal min-h-[44px] px-5 text-[14px] cursor-pointer"
          >
            {tr('Next')}
            <ArrowRight size={16} />
          </button>
        ) : (
          <button
            key="wizard-publish"
            type="button"
            onClick={handlePublish}
            disabled={saving || uploading}
            className="btn-seal min-h-[44px] px-5 text-[14px] cursor-pointer"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            {saving ? tr('Publishing…') : tr(editingRoom ? 'Save changes' : 'Publish vacancy')}
          </button>
        )}
      </div>
    </form>
  )
}

export function PostListingModal({ isOpen, onClose, editingRoom, onSaved }) {
  const { tr } = useLanguage()
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={tr(editingRoom ? 'Edit room vacancy' : 'Post a room')}
      subtitle={tr('Share a vacancy in under a minute. No phone numbers or @handles.')}
      maxWidth="max-w-2xl"
      bottomSheet
    >
      {isOpen && (
        <PostListingForm
          key={editingRoom?.id || 'new'}
          editingRoom={editingRoom}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Modal>
  )
}
