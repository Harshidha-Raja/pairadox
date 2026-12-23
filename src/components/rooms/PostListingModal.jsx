import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ImagePlus, Loader2, X } from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'
import { LOCALITIES } from '../../data/quizQuestions'
import { resolveRoomPhoto } from '../../assets/rooms'
import {
  createListing,
  getFriendlyListingError,
  getListingPhotoUrl,
  updateListing,
  uploadListingPhoto,
} from '../../lib/listings'
import { Modal } from '../ui/Modal'
import { FLAT_BHK_OPTIONS, FURNISHING_OPTIONS, ROOM_VACANCY_OPTIONS } from './listingUtils'

const MAX_PHOTOS = 6
const MAX_NOTE_LEN = 280
const MAX_DESC_LEN = 600

// Matches @handles/emails and phone numbers (7+ digits with optional separators).
const HANDLE_RE = /@[a-zA-Z0-9._-]+/
const PHONE_RE = /(?:\+?\d[\d\s().-]{6,}\d)/

const EXTRA_AMENITIES = [
  'Study Desk',
  'Balcony',
  'Two-Wheeler Parking',
  'Power Backup',
  'RO Water',
  'Washing Machine',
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
  const typePart = form.roomType || 'Shared room'
  const bhkPart = form.configuration ? ` in ${form.configuration}` : ''
  const areaPart = form.locality ? ` · ${form.locality}` : ''
  return `${typePart}${bhkPart}${areaPart}`.slice(0, 120)
}

function toStoragePath(value) {
  if (!value || typeof value !== 'string') return ''
  const marker = '/object/public/listing-photos/'
  const idx = value.indexOf(marker)
  return idx >= 0 ? value.slice(idx + marker.length) : value
}

function buildInitialForm(editingRoom) {
  if (!editingRoom) {
    return {
      locality: LOCALITIES[0],
      configuration: FLAT_BHK_OPTIONS[1],
      totalBeds: 3,
      availableBeds: 1,
      roomType: ROOM_VACANCY_OPTIONS[1],
      monthlyRent: '',
      deposit: '',
      genderPolicy: 'Bachelors',
      moveInAvailable: '',
      furnishing: FURNISHING_OPTIONS[1],
      wifi: true,
      ac: false,
      kitchen: true,
      attachedBath: true,
      amenities: [],
      flatmateNote: '',
      title: '',
      titleEdited: false,
      description: '',
      imagePaths: [],
    }
  }

  return {
    locality: LOCALITIES.includes(editingRoom.locality) ? editingRoom.locality : LOCALITIES[0],
    configuration: editingRoom.configuration || FLAT_BHK_OPTIONS[1],
    totalBeds: editingRoom.totalBeds ?? 2,
    availableBeds: editingRoom.availableBeds ?? 1,
    roomType: editingRoom.roomType || ROOM_VACANCY_OPTIONS[1],
    monthlyRent: editingRoom.monthlyRent ?? '',
    deposit: editingRoom.deposit ?? '',
    genderPolicy: editingRoom.genderPolicy || 'Bachelors',
    moveInAvailable: editingRoom.moveInAvailable || '',
    furnishing: editingRoom.furnishing || FURNISHING_OPTIONS[1],
    wifi: Boolean(editingRoom.wifi),
    ac: Boolean(editingRoom.ac),
    kitchen: Boolean(editingRoom.kitchen),
    attachedBath: Boolean(editingRoom.attachedBath),
    amenities: Array.isArray(editingRoom.amenities) ? editingRoom.amenities : [],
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
  { id: 3, label: 'Photos & details' },
]

function PostListingForm({ editingRoom, onClose, onSaved }) {
  const { tr } = useLanguage()
  const { user } = useAuth()
  const { showToast } = useApp()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState(() => buildInitialForm(editingRoom))
  const [uploadProgress, setUploadProgress] = useState(null) // { done, total } | null
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const uploading = Boolean(uploadProgress)
  const effectiveTitle = form.titleEdited && form.title.trim()
    ? form.title
    : buildAutoTitle(form)

  const toggleExtraAmenity = (label) => {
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
      const file = queue[i]
      const { path, error } = await uploadListingPhoto({ file, userId: user.id })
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
      const occupants = Number(form.totalBeds)
      const vacancies = Number(form.availableBeds)
      if (!Number.isInteger(occupants) || occupants < 1 || occupants > 8) {
        return tr('Enter total occupants between 1 and 8.')
      }
      if (!Number.isInteger(vacancies) || vacancies < 0 || vacancies > occupants) {
        return tr('Open vacancies must be between 0 and total occupants.')
      }
    }
    if (targetStep === 2) {
      const rentNum = Number(form.monthlyRent)
      if (!Number.isFinite(rentNum) || rentNum <= 0) {
        return tr('Enter a valid monthly rent per person.')
      }
      const noteErr = validateFreeText(form.flatmateNote, MAX_NOTE_LEN, 'Flatmate note')
      if (noteErr) return tr(noteErr)
    }
    if (targetStep === 3) {
      const titleErr = validateFreeText(effectiveTitle, 120, 'Title')
      if (titleErr) return tr(titleErr)
      if (effectiveTitle.trim().length < 2) return tr('Enter a listing title (at least 2 characters).')
      const descErr = validateFreeText(form.description, MAX_DESC_LEN, 'Description')
      if (descErr) return tr(descErr)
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

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (saving || uploading) return
    if (step < 3) {
      goNext()
      return
    }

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

    const totalBeds = Math.max(1, Math.round(Number(form.totalBeds)))
    const availableBeds = Math.max(0, Math.min(totalBeds, Math.round(Number(form.availableBeds))))
    const rentNum = Math.round(Number(form.monthlyRent))

    // owner_id is always the logged-in user (enforced both here and by DB trigger).
    const payload = {
      title: effectiveTitle.trim(),
      property_type: 'Shared Room',
      locality: form.locality,
      area_note: `${form.locality} (general area)`,
      room_type: form.roomType,
      configuration: form.configuration,
      total_beds: totalBeds,
      available_beds: availableBeds,
      rent_type: 'fixed',
      monthly_rent: rentNum,
      total_rent: rentNum * totalBeds,
      deposit: form.deposit !== '' ? Math.max(0, Math.round(Number(form.deposit))) : null,
      gender_policy: form.genderPolicy,
      move_in_available: form.moveInAvailable || null,
      furnishing: form.furnishing,
      wifi: Boolean(form.wifi),
      ac: Boolean(form.ac),
      kitchen: Boolean(form.kitchen),
      attached_bath: Boolean(form.attachedBath),
      amenities: form.amenities.slice(0, 30),
      house_rules: {
        ...(editingRoom?.houseRules || {}),
        flatmateNote: form.flatmateNote.trim() || null,
      },
      description: form.description.trim() || null,
      image_paths: form.imagePaths.slice(0, MAX_PHOTOS),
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

    showToast(editingRoom?.id ? 'Listing updated.' : 'Your room is now live!', 'success')
    onSaved?.(res.data)
    onClose?.()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Stepper matching ProfilePage style */}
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="vr-locality" className="block text-[13px] font-bold mb-1">{tr('Locality')} *</label>
            <select
              id="vr-locality"
              value={form.locality}
              onChange={(e) => setForm({ ...form, locality: e.target.value })}
              className="room-input w-full"
            >
              {LOCALITIES.map((l) => <option key={l} value={l}>{tr(l)}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="vr-flat-type" className="block text-[13px] font-bold mb-1">{tr('Flat type')} *</label>
            <select
              id="vr-flat-type"
              value={form.configuration}
              onChange={(e) => setForm({ ...form, configuration: e.target.value })}
              className="room-input w-full"
            >
              {FLAT_BHK_OPTIONS.map((opt) => <option key={opt} value={opt}>{tr(opt)}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="vr-occupants" className="block text-[13px] font-bold mb-1">{tr('Total occupants')} *</label>
            <input
              id="vr-occupants"
              type="number"
              min={1}
              max={8}
              value={form.totalBeds}
              onChange={(e) => setForm({ ...form, totalBeds: e.target.value })}
              className="room-input w-full"
            />
          </div>

          <div>
            <label htmlFor="vr-vacancies" className="block text-[13px] font-bold mb-1">{tr('Open vacancies')} *</label>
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

          <div className="sm:col-span-2">
            <label htmlFor="vr-type" className="block text-[13px] font-bold mb-1">{tr('Vacancy type')} *</label>
            <select
              id="vr-type"
              value={form.roomType}
              onChange={(e) => setForm({ ...form, roomType: e.target.value })}
              className="room-input w-full"
            >
              {ROOM_VACANCY_OPTIONS.map((opt) => <option key={opt} value={opt}>{tr(opt)}</option>)}
            </select>
          </div>
        </div>
      )}

      {/* Step 2: Money & rules */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="vr-rent" className="block text-[13px] font-bold mb-1">{tr('Rent per person (₹/mo)')} *</label>
              <input
                id="vr-rent"
                type="number"
                min={500}
                value={form.monthlyRent}
                onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })}
                className="room-input w-full"
              />
            </div>

            <div>
              <label htmlFor="vr-deposit" className="block text-[13px] font-bold mb-1">{tr('Deposit (₹, optional)')}</label>
              <input
                id="vr-deposit"
                type="number"
                min={0}
                value={form.deposit}
                onChange={(e) => setForm({ ...form, deposit: e.target.value })}
                className="room-input w-full"
              />
            </div>

            <div>
              <label htmlFor="vr-gender" className="block text-[13px] font-bold mb-1">{tr('Gender preference')}</label>
              <select
                id="vr-gender"
                value={form.genderPolicy}
                onChange={(e) => setForm({ ...form, genderPolicy: e.target.value })}
                className="room-input w-full"
              >
                <option value="Bachelors">{tr('Co-ed / Any')}</option>
                <option value="Female">{tr('Girls only')}</option>
                <option value="Male">{tr('Boys only')}</option>
              </select>
            </div>

            <div>
              <label htmlFor="vr-date" className="block text-[13px] font-bold mb-1">{tr('Available from')}</label>
              <input
                id="vr-date"
                type="date"
                value={form.moveInAvailable}
                onChange={(e) => setForm({ ...form, moveInAvailable: e.target.value })}
                className="room-input w-full"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="vr-furnishing" className="block text-[13px] font-bold mb-1">{tr('Furnishing')}</label>
              <select
                id="vr-furnishing"
                value={form.furnishing}
                onChange={(e) => setForm({ ...form, furnishing: e.target.value })}
                className="room-input w-full"
              >
                {FURNISHING_OPTIONS.map((opt) => <option key={opt} value={opt}>{tr(opt)}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[13px] font-bold">{tr('Amenities')}</p>
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'wifi', label: 'Wi-Fi' },
                { key: 'ac', label: 'AC' },
                { key: 'kitchen', label: 'Kitchen' },
                { key: 'attachedBath', label: 'Attached Bath' },
              ].map((item) => {
                const on = Boolean(form[item.key])
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setForm({ ...form, [item.key]: !on })}
                    className={`chip min-h-[44px] px-3.5 text-[13px] cursor-pointer ${on ? 'is-on' : ''}`}
                  >
                    {on && <Check size={14} />}
                    {tr(item.label)}
                  </button>
                )
              })}
              {EXTRA_AMENITIES.map((label) => {
                const on = form.amenities.includes(label)
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleExtraAmenity(label)}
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

      {/* Step 3: Photos & description */}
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
              placeholder={tr('Describe the room, bills split, and house vibe. No phone numbers or @handles.')}
              className="room-input w-full py-2.5 resize-none"
            />
          </div>

          <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            {tr('Students message you inside Pairadox after you accept their connect request.')}
          </p>
        </div>
      )}

      {/* Navigation buttons */}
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
            type="submit"
            disabled={saving || uploading}
            className="btn-seal min-h-[44px] px-5 text-[14px] cursor-pointer"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            {saving ? tr('Publishing…') : tr(editingRoom ? 'Save changes' : 'Publish room')}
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
      subtitle={tr('Leave out phone numbers, @handles, and exact door numbers.')}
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
