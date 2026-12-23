import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ImagePlus, Loader2, X } from 'lucide-react'
import { useLanguage } from '../i18n/useLanguage'
import { LOCALITIES } from '../data/quizQuestions'
import {
  checkInviteCode,
  getFriendlyListingError,
  normalizeIndianPhone,
  submitProperty,
  uploadListingPhoto,
} from '../lib/listings'
import {
  FLAT_BHK_OPTIONS,
  FURNISHING_OPTIONS,
  readRoomsQueryParams,
} from '../components/rooms/listingUtils'
import '../components/rooms/rooms.css'

const MAX_PHOTOS = 8
const MAX_DESC_LEN = 1500
const OTHER_LOCALITY = '__other__'
const EXACT_CONSENT_TEXT =
  'I confirm that I am authorised to submit this property listing and consent to Pairadox displaying the submitted property details, photographs and contact information for accommodation discovery.'
const EXACT_SUCCESS_TEXT =
  'Your property has been submitted successfully! Our team will review your listing before it appears on Pairadox.'

const FLAT_AMENITY_CHIPS = [
  'Lift',
  'Balcony',
  'Power Backup',
  'Covered Parking',
  'Two-Wheeler Parking',
  '24x7 Security',
  'Gated Society',
  'Wi-Fi Ready',
  'AC',
  'Washing Machine Point',
  'RO Water',
  'CCTV',
]

const STEPS = [
  { id: 1, label: 'About you' },
  { id: 2, label: 'The property' },
  { id: 3, label: 'Photos' },
  { id: 4, label: 'Consent' },
]

function readInviteCodeFromUrl() {
  if (typeof window === 'undefined') return ''
  const fromHash = (readRoomsQueryParams().get('code') || '').trim()
  const fromSearch = (new URLSearchParams(window.location.search).get('code') || '').trim()
  return (fromHash || fromSearch).replace(/[.,;:!?)]+$/, '')
}

export function SubmitPropertyPage() {
  const { tr } = useLanguage()
  const [inviteCode, setInviteCode] = useState(readInviteCodeFromUrl)
  const [checkingCode, setCheckingCode] = useState(true)
  const [codeValid, setCodeValid] = useState(false)
  const [checkError, setCheckError] = useState('')

  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    providerName: '',
    providerType: 'owner',
    phone: '',
    whatsapp: '',
    email: '',
    title: '',
    locality: LOCALITIES[0],
    customLocality: '',
    address: '',
    configuration: FLAT_BHK_OPTIONS[1],
    rentType: 'fixed',
    monthlyRent: '',
    deposit: '',
    maintenance: 0,
    furnishing: FURNISHING_OPTIONS[1],
    genderPolicy: 'Bachelors / Family',
    moveInAvailable: '',
    amenities: [],
    description: '',
    consent: false,
  })
  const [photos, setPhotos] = useState([]) // [{ path, preview }]
  const [uploadProgress, setUploadProgress] = useState(null) // { done, total } | null
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const uploading = Boolean(uploadProgress)

  useEffect(() => {
    const syncCode = () => setInviteCode(readInviteCodeFromUrl())
    window.addEventListener('hashchange', syncCode)
    return () => window.removeEventListener('hashchange', syncCode)
  }, [])

  useEffect(() => {
    let active = true
    checkInviteCode(inviteCode).then(({ valid, error: rpcErr }) => {
      if (!active) return
      if (rpcErr) {
        setCheckError(getFriendlyListingError(rpcErr))
        setCodeValid(false)
      } else {
        setCheckError('')
        setCodeValid(Boolean(valid))
      }
      setCheckingCode(false)
    })
    return () => { active = false }
  }, [inviteCode])

  const toggleAmenity = (label) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(label)
        ? prev.amenities.filter((a) => a !== label)
        : [...prev.amenities, label],
    }))
  }

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length || !codeValid) return

    const remaining = MAX_PHOTOS - photos.length
    if (remaining <= 0) {
      setError(tr(`You can upload up to ${MAX_PHOTOS} photos.`))
      return
    }

    const queue = files.slice(0, remaining)
    setError('')
    setUploadProgress({ done: 0, total: queue.length })
    const added = []

    for (let i = 0; i < queue.length; i += 1) {
      const { path, url, error: uploadErr } = await uploadListingPhoto({ file: queue[i], inviteCode })
      setUploadProgress({ done: i + 1, total: queue.length })
      if (uploadErr) {
        setError(getFriendlyListingError(uploadErr))
        continue
      }
      if (path) added.push({ path, preview: url })
    }

    setUploadProgress(null)
    if (added.length) {
      setPhotos((prev) => [...prev, ...added].slice(0, MAX_PHOTOS))
    }
  }

  const validateStep = (target) => {
    if (target === 1) {
      if (form.providerName.trim().length < 2) return tr('Enter your name.')
      const normPhone = normalizeIndianPhone(form.phone)
      if (!normPhone) return tr('Enter a valid 10-digit Indian phone number.')
      if (form.whatsapp.trim() && normalizeIndianPhone(form.whatsapp) === null) {
        return tr('Enter a valid 10-digit Indian WhatsApp number.')
      }
      if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        return tr('Enter a valid email address or leave it blank.')
      }
    }
    if (target === 2) {
      if (form.title.trim().length < 2) return tr('Enter a property title.')
      if (form.locality === OTHER_LOCALITY && form.customLocality.trim().length < 2) {
        return tr('Enter your area / location name (at least 2 characters).')
      }
      if (form.rentType === 'fixed' && (!form.monthlyRent || Number(form.monthlyRent) <= 0)) {
        return tr('Enter the monthly rent, or select Negotiable / Contact for price.')
      }
      if (form.description.length > MAX_DESC_LEN) {
        return tr(`Description must be ${MAX_DESC_LEN} characters or fewer.`)
      }
    }
    if (target === 4 && !form.consent) {
      return tr('Please check the consent box to submit your property.')
    }
    return null
  }

  const goNext = () => {
    const err = validateStep(step)
    if (err) {
      setError(err)
      return
    }
    setError('')
    setStep((s) => Math.min(4, s + 1))
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    if (submitting || uploading) return
    if (step < 4) {
      goNext()
      return
    }
    for (const s of [1, 2, 3, 4]) {
      const err = validateStep(s)
      if (err) {
        setStep(s)
        setError(err)
        return
      }
    }

    const normPhone = normalizeIndianPhone(form.phone)
    const normWhatsapp = normalizeIndianPhone(form.whatsapp) || normPhone
    const resolvedLocality = form.locality === OTHER_LOCALITY ? form.customLocality.trim() : form.locality

    setSubmitting(true)
    setError('')
    const { data, error: rpcErr } = await submitProperty({
      inviteCode,
      title: form.title.trim(),
      locality: resolvedLocality,
      address: form.address.trim() || null,
      providerName: form.providerName.trim(),
      providerType: form.providerType,
      phone: normPhone,
      whatsapp: normWhatsapp,
      email: form.email.trim() || null,
      rentType: form.rentType,
      monthlyRent: form.rentType === 'fixed' ? form.monthlyRent : null,
      totalRent: form.rentType === 'fixed' ? form.monthlyRent : null,
      deposit: form.deposit || null,
      maintenance: form.maintenance || 0,
      configuration: form.configuration,
      furnishing: form.furnishing,
      genderPolicy: form.genderPolicy,
      moveInAvailable: form.moveInAvailable || null,
      description: form.description.trim() || null,
      amenities: form.amenities,
      imagePaths: photos.map((p) => p.path),
      consent: form.consent,
    })
    setSubmitting(false)

    if (rpcErr || !data) {
      setError(getFriendlyListingError(rpcErr))
      return
    }
    setSubmitted(true)
  }

  if (checkingCode) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center">
        <p className="text-[14px]" style={{ color: 'var(--text-muted)' }}>
          {tr('Checking invite link…')}
        </p>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="paper-card p-8 text-center space-y-4">
          <CheckCircle2 size={48} className="mx-auto" style={{ color: 'var(--pink)' }} />
          <h1 className="display-title text-3xl" style={{ color: 'var(--text)' }}>
            {tr('Submitted for review')}
          </h1>
          <p className="text-[14px] leading-relaxed" style={{ color: 'var(--text)' }}>
            {tr(EXACT_SUCCESS_TEXT)}
          </p>
        </div>
      </div>
    )
  }

  if (!codeValid) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="paper-card p-8 text-center space-y-3" role="alert">
          <h1 className="display-title text-3xl" style={{ color: 'var(--text)' }}>
            {tr(checkError ? 'Could not verify link' : 'This link is invalid or has expired.')}
          </h1>
          <p className="text-[14px]" style={{ color: 'var(--text-muted)' }}>
            {tr(checkError || 'Please request a fresh one-time submission link from the Pairadox team.')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div>
        <h1 className="display-title text-4xl sm:text-5xl" style={{ color: 'var(--text)' }}>
          {tr('List your')} <span className="hl">{tr('property')}</span>
        </h1>
        <p className="text-[14px] mt-2" style={{ color: 'var(--text-muted)' }}>
          {tr('No login needed. Our team reviews every flat before it appears to SRM students.')}
        </p>
      </div>

      {/* 4-step stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="tablist" aria-label={tr('Submission steps')}>
        {STEPS.map((s) => {
          const active = step === s.id
          const done = step > s.id
          return (
            <button
              key={s.id}
              type="button"
              disabled={submitting || uploading}
              onClick={() => {
                if (s.id <= step) {
                  setError('')
                  setStep(s.id)
                } else if (s.id === step + 1) {
                  goNext()
                }
              }}
              aria-current={active ? 'step' : undefined}
              className="flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] rounded-2xl text-[13px] font-bold border-2 cursor-pointer"
              style={
                active
                  ? { background: 'var(--pink)', borderColor: 'var(--ink)', color: 'var(--ink)' }
                  : done
                    ? { background: 'var(--pink-soft)', borderColor: 'var(--pink)', color: 'var(--text)' }
                    : { background: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--text-muted)' }
              }
            >
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0"
                style={
                  done
                    ? { background: 'var(--pink)', color: 'var(--ink)' }
                    : active
                      ? { background: 'var(--ink)', color: 'var(--cream)' }
                      : { background: 'var(--surface-2)', color: 'var(--text-muted)' }
                }
              >
                {done ? <Check size={12} strokeWidth={3} /> : s.id}
              </span>
              <span className="truncate">{tr(s.label)}</span>
            </button>
          )
        })}
      </div>

      <form onSubmit={handleSubmit} className="paper-card p-6 sm:p-8 space-y-5">
        {error && (
          <p
            role="alert"
            className="rounded-xl border-2 px-4 py-3 text-[13px] font-bold"
            style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink-deep)', color: 'var(--text)' }}
          >
            {error}
          </p>
        )}

        {/* Step 1: About you */}
        {step === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="lp-name" className="block text-[13px] font-bold mb-1">{tr('Your name')} *</label>
              <input
                id="lp-name"
                value={form.providerName}
                onChange={(e) => setForm({ ...form, providerName: e.target.value })}
                className="room-input w-full"
              />
            </div>

            <div>
              <label htmlFor="lp-role" className="block text-[13px] font-bold mb-1">{tr('Provider type')} *</label>
              <select
                id="lp-role"
                value={form.providerType}
                onChange={(e) => setForm({ ...form, providerType: e.target.value })}
                className="room-input w-full"
              >
                <option value="owner">{tr('Owner')}</option>
                <option value="broker">{tr('Broker')}</option>
                <option value="manager">{tr('Property manager')}</option>
              </select>
            </div>

            <div>
              <label htmlFor="lp-phone" className="block text-[13px] font-bold mb-1">{tr('Phone number')} *</label>
              <input
                id="lp-phone"
                type="tel"
                placeholder="9876543210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="room-input w-full"
              />
              <span className="block text-[13px] mt-1" style={{ color: 'var(--text-muted)' }}>
                {tr('10-digit Indian number (saved as +91).')}
              </span>
            </div>

            <div>
              <label htmlFor="lp-wa" className="block text-[13px] font-bold mb-1">{tr('WhatsApp number (optional)')}</label>
              <input
                id="lp-wa"
                type="tel"
                placeholder="9876543210"
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                className="room-input w-full"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="lp-email" className="block text-[13px] font-bold mb-1">{tr('Email (optional)')}</label>
              <input
                id="lp-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@example.com"
                className="room-input w-full"
              />
            </div>
          </div>
        )}

        {/* Step 2: The property */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="lp-title" className="block text-[13px] font-bold mb-1">{tr('Property title')} *</label>
                <input
                  id="lp-title"
                  maxLength={120}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={tr('e.g. Spacious 2BHK near Potheri station')}
                  className="room-input w-full"
                />
              </div>

              <div>
                <label htmlFor="lp-locality" className="block text-[13px] font-bold mb-1">{tr('Locality')} *</label>
                <select
                  id="lp-locality"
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
                  <label htmlFor="lp-custom-locality" className="block text-[13px] font-bold mb-1">{tr('Enter area / location')} *</label>
                  <input
                    id="lp-custom-locality"
                    maxLength={80}
                    value={form.customLocality}
                    onChange={(e) => setForm({ ...form, customLocality: e.target.value })}
                    placeholder={tr('e.g. Maraimalai Nagar, Tambaram, Singaperumal Koil')}
                    className="room-input w-full"
                  />
                </div>
              )}

              <div>
                <label htmlFor="lp-bhk" className="block text-[13px] font-bold mb-1">{tr('BHK')}</label>
                <select
                  id="lp-bhk"
                  value={form.configuration}
                  onChange={(e) => setForm({ ...form, configuration: e.target.value })}
                  className="room-input w-full"
                >
                  {FLAT_BHK_OPTIONS.map((opt) => <option key={opt} value={opt}>{tr(opt)}</option>)}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="lp-address" className="block text-[13px] font-bold mb-1">{tr('Address or landmark (optional)')}</label>
                <input
                  id="lp-address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder={tr('Shown only as published property info')}
                  className="room-input w-full"
                />
              </div>

              <div>
                <label htmlFor="lp-rent-type" className="block text-[13px] font-bold mb-1">{tr('Rent type')}</label>
                <select
                  id="lp-rent-type"
                  value={form.rentType}
                  onChange={(e) => setForm({ ...form, rentType: e.target.value })}
                  className="room-input w-full"
                >
                  <option value="fixed">{tr('Fixed')}</option>
                  <option value="negotiable">{tr('Negotiable')}</option>
                  <option value="contact">{tr('Contact for price')}</option>
                </select>
              </div>

              {form.rentType === 'fixed' && (
                <div>
                  <label htmlFor="lp-rent" className="block text-[13px] font-bold mb-1">{tr('Monthly rent (₹)')} *</label>
                  <input
                    id="lp-rent"
                    type="number"
                    min={0}
                    value={form.monthlyRent}
                    onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })}
                    className="room-input w-full"
                  />
                </div>
              )}

              <div>
                <label htmlFor="lp-deposit" className="block text-[13px] font-bold mb-1">{tr('Deposit (₹)')}</label>
                <input
                  id="lp-deposit"
                  type="number"
                  min={0}
                  value={form.deposit}
                  onChange={(e) => setForm({ ...form, deposit: e.target.value })}
                  className="room-input w-full"
                />
              </div>

              <div>
                <label htmlFor="lp-furnishing" className="block text-[13px] font-bold mb-1">{tr('Furnishing')}</label>
                <select
                  id="lp-furnishing"
                  value={form.furnishing}
                  onChange={(e) => setForm({ ...form, furnishing: e.target.value })}
                  className="room-input w-full"
                >
                  {FURNISHING_OPTIONS.map((opt) => <option key={opt} value={opt}>{tr(opt)}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="lp-gender" className="block text-[13px] font-bold mb-1">{tr('Who it suits')}</label>
                <select
                  id="lp-gender"
                  value={form.genderPolicy}
                  onChange={(e) => setForm({ ...form, genderPolicy: e.target.value })}
                  className="room-input w-full"
                >
                  <option value="Bachelors / Family">{tr('Bachelors / Family')}</option>
                  <option value="Bachelors">{tr('Bachelors (Any)')}</option>
                  <option value="Female">{tr('Girls only')}</option>
                  <option value="Male">{tr('Boys only')}</option>
                </select>
              </div>

              <div>
                <label htmlFor="lp-date" className="block text-[13px] font-bold mb-1">{tr('Available from')}</label>
                <input
                  id="lp-date"
                  type="date"
                  value={form.moveInAvailable}
                  onChange={(e) => setForm({ ...form, moveInAvailable: e.target.value })}
                  className="room-input w-full"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[13px] font-bold">{tr('Amenities')}</p>
              <div className="flex flex-wrap gap-2">
                {FLAT_AMENITY_CHIPS.map((label) => {
                  const on = form.amenities.includes(label)
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleAmenity(label)}
                      className={`chip min-h-[44px] px-3.5 text-[13px] cursor-pointer ${on ? 'is-on' : ''}`}
                    >
                      {on && <Check size={14} />}
                      {tr(label)}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="lp-desc" className="text-[13px] font-bold">{tr('Description')}</label>
                <span className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                  {form.description.length}/{MAX_DESC_LEN}
                </span>
              </div>
              <textarea
                id="lp-desc"
                rows={3}
                maxLength={MAX_DESC_LEN}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder={tr('Share details on rooms, bathrooms, bills, and lease rules.')}
                className="room-input w-full py-2.5 resize-none"
              />
            </div>
          </div>
        )}

        {/* Step 3: Photos */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer">
                {uploading ? <Loader2 size={17} className="animate-spin" /> : <ImagePlus size={17} style={{ color: 'var(--pink)' }} />}
                {uploading ? tr(`Uploading ${uploadProgress.done}/${uploadProgress.total}…`) : tr('Upload photos')}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploading || photos.length >= MAX_PHOTOS}
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>
              <span className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                {photos.length}/{MAX_PHOTOS} · JPEG, PNG, WebP (max 5 MB)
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

            {photos.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed p-8 text-center text-[14px]" style={{ borderColor: 'var(--line)', color: 'var(--text-muted)' }}>
                {tr('Add up to 8 clear photos of bedrooms, hall, kitchen, and bathroom.')}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {photos.map((photo, idx) => (
                  <div key={photo.path} className="relative aspect-[4/3] rounded-xl overflow-hidden border-2" style={{ borderColor: 'var(--line)' }}>
                    <img src={photo.preview} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                      style={{ background: 'var(--ink)', color: 'var(--cream)' }}
                      aria-label={tr('Remove photo')}
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 4: Consent */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="room-tile space-y-1 text-[13px]">
              <p className="font-display font-extrabold text-lg" style={{ color: 'var(--text)' }}>
                {form.title || tr('Untitled flat')}
              </p>
              <p style={{ color: 'var(--text-muted)' }}>
                {tr(form.locality === OTHER_LOCALITY ? form.customLocality.trim() : form.locality)} · {form.configuration} · {form.rentType === 'fixed' ? `₹${form.monthlyRent}/mo` : tr(form.rentType)} · {photos.length} {tr(photos.length === 1 ? 'photo' : 'photos')}
              </p>
              <p style={{ color: 'var(--text-muted)' }}>
                {form.providerName} ({tr(form.providerType)}) · {normalizeIndianPhone(form.phone) || form.phone}
              </p>
            </div>

            <label className="flex items-start gap-3 p-4 rounded-2xl border-2 text-[14px] leading-relaxed cursor-pointer" style={{ borderColor: form.consent ? 'var(--pink)' : 'var(--line)', background: form.consent ? 'var(--pink-soft)' : 'var(--surface-2)' }}>
              <input
                type="checkbox"
                checked={form.consent}
                onChange={(e) => setForm({ ...form, consent: e.target.checked })}
                className="w-5 h-5 mt-0.5 shrink-0"
                style={{ accentColor: 'var(--pink)' }}
              />
              <span>{tr(EXACT_CONSENT_TEXT)}</span>
            </label>
          </div>
        )}

        {/* Navigation buttons */}
        <div className="flex items-center justify-between gap-2.5 pt-3 border-t-2" style={{ borderColor: 'var(--line)' }}>
          {step > 1 ? (
            <button
              type="button"
              disabled={submitting || uploading}
              onClick={() => {
                setError('')
                setStep((s) => s - 1)
              }}
              className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
            >
              <ArrowLeft size={16} />
              {tr('Back')}
            </button>
          ) : (
            <span />
          )}

          {step < 4 ? (
            <button
              key="lp-next"
              type="button"
              disabled={submitting || uploading}
              onClick={goNext}
              className="btn-seal min-h-[44px] px-5 text-[14px] cursor-pointer"
            >
              {tr('Next')}
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              key="lp-submit"
              type="button"
              onClick={handleSubmit}
              disabled={submitting || uploading || !form.consent}
              className="btn-seal min-h-[44px] px-6 text-[14px] cursor-pointer"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? tr('Submitting…') : tr('Submit property')}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
