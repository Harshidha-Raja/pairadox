import { useState } from 'react'
import { Check, CheckCircle2, ImagePlus, Loader2, X } from 'lucide-react'
import { useLanguage } from '../i18n/useLanguage'
import { LOCALITIES } from '../data/quizQuestions'
import {
  cleanPhoneNumber,
  getFriendlyListingError,
  isValidPhoneNumber,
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

export function SubmitPropertyPage() {
  const { tr } = useLanguage()
  const [inviteCode] = useState(() => (readRoomsQueryParams().get('code') || '').trim())
  const codeLooksValid = /^[A-Za-z0-9_-]{24,64}$/.test(inviteCode)

  const [form, setForm] = useState({
    title: '',
    locality: LOCALITIES[0],
    configuration: FLAT_BHK_OPTIONS[1],
    furnishing: FURNISHING_OPTIONS[1],
    genderPolicy: 'Bachelors / Family',
    rentType: 'fixed',
    monthlyRent: '',
    deposit: '',
    maintenance: 0,
    moveInAvailable: '',
    publicLandmark: '',
    description: '',
    amenities: [],
    providerName: '',
    providerType: 'owner',
    phone: '',
    whatsapp: '',
    consent: false,
  })
  const [photos, setPhotos] = useState([]) // [{ path, preview }]
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submittedId, setSubmittedId] = useState(null)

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
    if (!files.length || !codeLooksValid) return

    const remaining = MAX_PHOTOS - photos.length
    if (remaining <= 0) {
      setError(tr(`You can upload up to ${MAX_PHOTOS} photos.`))
      return
    }

    setUploading(true)
    setError('')
    const added = []
    for (const file of files.slice(0, remaining)) {
      const { path, url, error: uploadErr } = await uploadListingPhoto({ file, inviteCode })
      if (uploadErr) {
        setError(getFriendlyListingError(uploadErr))
        continue
      }
      if (path) added.push({ path, preview: url })
    }
    setUploading(false)
    if (added.length) {
      setPhotos((prev) => [...prev, ...added].slice(0, MAX_PHOTOS))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!codeLooksValid) {
      setError(tr('This submission link is invalid. Ask Pairadox for a fresh invite link.'))
      return
    }
    if (!form.consent) {
      setError(tr('Please confirm you agree to share these listing details.'))
      return
    }
    if (form.rentType === 'fixed' && (!form.monthlyRent || Number(form.monthlyRent) <= 0)) {
      setError(tr('Enter a monthly rent amount, or choose Negotiable / Contact for price.'))
      return
    }

    const cleanedPhone = cleanPhoneNumber(form.phone)
    const cleanedWhatsapp = cleanPhoneNumber(form.whatsapp)
    if (!cleanedPhone && !cleanedWhatsapp) {
      setError(tr('Enter a phone or WhatsApp number so verified students can reach you.'))
      return
    }
    if (!isValidPhoneNumber(cleanedPhone) || !isValidPhoneNumber(cleanedWhatsapp)) {
      setError(tr('Phone and WhatsApp numbers must be 10 to 13 digits (optional leading +).'))
      return
    }

    setSubmitting(true)
    const { data, error: rpcErr } = await submitProperty({
      inviteCode,
      title: form.title,
      locality: form.locality,
      providerName: form.providerName,
      providerType: form.providerType,
      phone: cleanedPhone,
      whatsapp: cleanedWhatsapp,
      rentType: form.rentType,
      monthlyRent: form.rentType === 'contact' ? null : form.monthlyRent,
      totalRent: form.rentType === 'contact' ? null : form.monthlyRent,
      deposit: form.deposit || null,
      maintenance: form.maintenance || 0,
      configuration: form.configuration,
      furnishing: form.furnishing,
      genderPolicy: form.genderPolicy,
      moveInAvailable: form.moveInAvailable || null,
      publicLandmark: form.publicLandmark,
      description: form.description,
      amenities: form.amenities,
      imagePaths: photos.map((p) => p.path),
      consent: form.consent,
    })
    setSubmitting(false)

    if (rpcErr || !data) {
      setError(getFriendlyListingError(rpcErr))
      return
    }
    setSubmittedId(data)
  }

  if (submittedId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="paper-card p-8 text-center space-y-4">
          <CheckCircle2 size={48} className="mx-auto" style={{ color: 'var(--pink)' }} />
          <h1 className="display-title text-3xl" style={{ color: 'var(--text)' }}>
            {tr('Listing submitted!')}
          </h1>
          <p className="text-[14px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            {tr('Thank you. Your flat has been sent to Pairadox for review. Once approved, verified SRM students will be able to see it and contact you directly.')}
          </p>
        </div>
      </div>
    )
  }

  if (!codeLooksValid) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="paper-card p-8 text-center space-y-3" role="alert">
          <h1 className="display-title text-3xl" style={{ color: 'var(--text)' }}>
            {tr('Invite link needed')}
          </h1>
          <p className="text-[14px]" style={{ color: 'var(--text-muted)' }}>
            {tr('Property submissions require a valid one-time invite link from the Pairadox team.')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div>
        <h1 className="display-title text-4xl sm:text-5xl" style={{ color: 'var(--text)' }}>
          {tr('List your')} <span className="hl">{tr('flat')}</span>
        </h1>
        <p className="text-[14px] mt-2" style={{ color: 'var(--text-muted)' }}>
          {tr('Your listing is reviewed before going live. Your phone number is shown only to signed-in SRM students.')}
        </p>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="sub-title" className="block text-[13px] font-bold mb-1">
              {tr('Flat title')} *
            </label>
            <input
              id="sub-title"
              required
              maxLength={120}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={tr('e.g. Spacious 2BHK near Potheri station')}
              className="room-input w-full"
            />
          </div>

          <div>
            <label htmlFor="sub-area" className="block text-[13px] font-bold mb-1">{tr('Area')} *</label>
            <select
              id="sub-area"
              value={form.locality}
              onChange={(e) => setForm({ ...form, locality: e.target.value })}
              className="room-input w-full"
            >
              {LOCALITIES.map((l) => <option key={l} value={l}>{tr(l)}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="sub-bhk" className="block text-[13px] font-bold mb-1">{tr('Configuration')}</label>
            <select
              id="sub-bhk"
              value={form.configuration}
              onChange={(e) => setForm({ ...form, configuration: e.target.value })}
              className="room-input w-full"
            >
              {FLAT_BHK_OPTIONS.map((opt) => <option key={opt} value={opt}>{tr(opt)}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="sub-rent-type" className="block text-[13px] font-bold mb-1">{tr('Rent pricing')}</label>
            <select
              id="sub-rent-type"
              value={form.rentType}
              onChange={(e) => setForm({ ...form, rentType: e.target.value })}
              className="room-input w-full"
            >
              <option value="fixed">{tr('Fixed monthly rent')}</option>
              <option value="negotiable">{tr('Negotiable')}</option>
              <option value="contact">{tr('Contact for price')}</option>
            </select>
          </div>

          {form.rentType !== 'contact' && (
            <div>
              <label htmlFor="sub-rent" className="block text-[13px] font-bold mb-1">
                {tr('Monthly rent (₹)')} {form.rentType === 'fixed' ? '*' : ''}
              </label>
              <input
                id="sub-rent"
                type="number"
                min={0}
                required={form.rentType === 'fixed'}
                value={form.monthlyRent}
                onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })}
                className="room-input w-full"
              />
            </div>
          )}

          <div>
            <label htmlFor="sub-deposit" className="block text-[13px] font-bold mb-1">{tr('Security deposit (₹)')}</label>
            <input
              id="sub-deposit"
              type="number"
              min={0}
              value={form.deposit}
              onChange={(e) => setForm({ ...form, deposit: e.target.value })}
              className="room-input w-full"
            />
          </div>

          <div>
            <label htmlFor="sub-maintenance" className="block text-[13px] font-bold mb-1">{tr('Maintenance (₹/mo)')}</label>
            <input
              id="sub-maintenance"
              type="number"
              min={0}
              value={form.maintenance}
              onChange={(e) => setForm({ ...form, maintenance: e.target.value })}
              className="room-input w-full"
            />
          </div>

          <div>
            <label htmlFor="sub-furnishing" className="block text-[13px] font-bold mb-1">{tr('Furnishing')}</label>
            <select
              id="sub-furnishing"
              value={form.furnishing}
              onChange={(e) => setForm({ ...form, furnishing: e.target.value })}
              className="room-input w-full"
            >
              {FURNISHING_OPTIONS.map((opt) => <option key={opt} value={opt}>{tr(opt)}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="sub-gender" className="block text-[13px] font-bold mb-1">{tr('Preferred tenants')}</label>
            <select
              id="sub-gender"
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
            <label htmlFor="sub-movein" className="block text-[13px] font-bold mb-1">{tr('Available from')}</label>
            <input
              id="sub-movein"
              type="date"
              value={form.moveInAvailable}
              onChange={(e) => setForm({ ...form, moveInAvailable: e.target.value })}
              className="room-input w-full"
            />
          </div>

          <div>
            <label htmlFor="sub-landmark" className="block text-[13px] font-bold mb-1">{tr('Nearby public landmark')}</label>
            <input
              id="sub-landmark"
              maxLength={90}
              value={form.publicLandmark}
              onChange={(e) => setForm({ ...form, publicLandmark: e.target.value })}
              placeholder={tr('e.g. Near Potheri Railway Station')}
              className="room-input w-full"
            />
          </div>
        </div>

        {/* Amenities */}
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

        {/* Photos */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer">
              {uploading ? <Loader2 size={17} className="animate-spin" /> : <ImagePlus size={17} style={{ color: 'var(--pink)' }} />}
              {uploading ? tr('Uploading…') : tr('Upload flat photos')}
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
          {photos.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {photos.map((photo, idx) => (
                <div key={photo.path} className="relative w-24 h-18 rounded-xl overflow-hidden border-2" style={{ borderColor: 'var(--line)' }}>
                  <img src={photo.preview} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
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

        {/* Description */}
        <div>
          <label htmlFor="sub-desc" className="block text-[13px] font-bold mb-1">{tr('Description')}</label>
          <textarea
            id="sub-desc"
            rows={3}
            maxLength={1500}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder={tr('Share details on rooms, bathrooms, electricity/water billing, and lease terms.')}
            className="room-input w-full py-2.5 resize-none"
          />
        </div>

        {/* Provider contact (private — visible only to signed-in SRM students) */}
        <div className="pt-3 border-t-2 space-y-4" style={{ borderColor: 'var(--line)' }}>
          <p className="text-[14px] font-extrabold">{tr('Your contact details (signed-in SRM students only)')}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sub-provider-name" className="block text-[13px] font-bold mb-1">{tr('Your name')} *</label>
              <input
                id="sub-provider-name"
                required
                value={form.providerName}
                onChange={(e) => setForm({ ...form, providerName: e.target.value })}
                className="room-input w-full"
              />
            </div>
            <div>
              <label htmlFor="sub-provider-type" className="block text-[13px] font-bold mb-1">{tr('Role')} *</label>
              <select
                id="sub-provider-type"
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
              <label htmlFor="sub-phone" className="block text-[13px] font-bold mb-1">{tr('Phone number')} *</label>
              <input
                id="sub-phone"
                type="tel"
                required
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="room-input w-full"
              />
            </div>
            <div>
              <label htmlFor="sub-whatsapp" className="block text-[13px] font-bold mb-1">{tr('WhatsApp number (optional)')}</label>
              <input
                id="sub-whatsapp"
                type="tel"
                placeholder="+91 98765 43210"
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                className="room-input w-full"
              />
            </div>
          </div>
        </div>

        <label className="flex items-start gap-3 min-h-[44px] text-[13px] cursor-pointer">
          <input
            type="checkbox"
            checked={form.consent}
            onChange={(e) => setForm({ ...form, consent: e.target.checked })}
            className="w-5 h-5 mt-0.5 shrink-0"
            style={{ accentColor: 'var(--pink)' }}
          />
          <span>
            {tr('I confirm these listing details are accurate and agree for signed-in SRM students to contact me on the number provided.')}
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting || uploading}
          className="btn-seal w-full min-h-[48px] text-[15px] cursor-pointer"
        >
          {submitting ? tr('Submitting…') : tr('Submit for review')}
        </button>
      </form>
    </div>
  )
}
