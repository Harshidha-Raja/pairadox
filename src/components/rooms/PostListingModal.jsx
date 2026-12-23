import { useLanguage } from '../../i18n/useLanguage'
import { useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { LOCALITIES, ROOM_TYPES } from '../../data/quizQuestions'
import { resolveRoomPhoto } from '../../assets/rooms'
import { Modal } from '../ui/Modal'

const EMPTY_FORM = {
  title: '',
  propertyType: 'Shared Apartment',
  locality: LOCALITIES[0],
  areaNote: '',
  publicLandmark: '',
  commuteMins: 10,
  monthlyRent: 7000,
  deposit: 14000,
  maintenance: 500,
  electricity: 'Split equally by meter',
  roomType: ROOM_TYPES[1],
  totalBeds: 2,
  availableBeds: 1,
  furnishing: 'Semi-Furnished',
  wifi: true,
  ac: true,
  kitchen: true,
  attachedBath: true,
  genderPolicy: 'Any student',
  guardianApproved: false,
  moveInAvailable: '2027-01-15',
  description: '',
  imageSlots: ['twin', 'living'],
  useGooglePhotos: false,
}

function PostListingForm({ editingRoom, onClose }) {
  const { tr } = useLanguage()
  const { addOrUpdateRoom, showToast } = useApp()
  const [form, setForm] = useState(() =>
    editingRoom ? { ...EMPTY_FORM, ...editingRoom } : EMPTY_FORM
  )

  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 3)
    files.forEach((file) => {
      if (!file.type.startsWith('image/')) return
      const reader = new FileReader()
      reader.onload = () => {
        setForm((prev) => ({
          ...prev,
          useGooglePhotos: false,
          imageSlots: [reader.result, ...(prev.imageSlots || [])].slice(0, 4),
        }))
      }
      reader.readAsDataURL(file)
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.description.trim()) {
      showToast('Please add a title and short description.', 'warning')
      return
    }
    addOrUpdateRoom({
      ...form,
      monthlyRent: Number(form.monthlyRent) || 7000,
      deposit: Number(form.deposit) || 0,
      maintenance: Number(form.maintenance) || 0,
      commuteMins: Number(form.commuteMins) || 10,
      totalBeds: Number(form.totalBeds) || 1,
      availableBeds: Number(form.availableBeds) || 0,
      areaNote: form.areaNote.trim() || `${form.locality} (general area only — address private)`,
    })
    onClose?.()
  }

  return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Listing Title")}</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={tr("e.g. Sunny Twin Bed near Potheri Lake")}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("General Locality")}</label>
            <select
              value={form.locality}
              onChange={(e) => setForm({ ...form, locality: e.target.value, publicLandmark: '' })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
            >
              {LOCALITIES.map((l) => <option key={l} value={l}>{tr(l)}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Room Type")}</label>
            <select
              value={form.roomType}
              onChange={(e) => setForm({ ...form, roomType: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
            >
              {ROOM_TYPES.map((rt) => <option key={rt} value={rt}>{tr(rt)}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Monthly Rent / person (₹)")}</label>
            <input
              type="number"
              min={1500}
              value={form.monthlyRent}
              onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Security Deposit (₹)")}</label>
            <input
              type="number"
              min={0}
              value={form.deposit}
              onChange={(e) => setForm({ ...form, deposit: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Total Beds")}</label>
            <input
              type="number"
              min={1}
              max={6}
              value={form.totalBeds}
              onChange={(e) => setForm({ ...form, totalBeds: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Available Beds")}</label>
            <input
              type="number"
              min={0}
              max={6}
              value={form.availableBeds}
              onChange={(e) => setForm({ ...form, availableBeds: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Est. Commute (mins)")}</label>
            <input
              type="number"
              min={1}
              max={90}
              value={form.commuteMins}
              onChange={(e) => setForm({ ...form, commuteMins: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Maintenance (₹/mo)")}</label>
            <input
              type="number"
              min={0}
              value={form.maintenance}
              onChange={(e) => setForm({ ...form, maintenance: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
        </div>

        {/* Amenities */}
        <div className="flex flex-wrap gap-3 text-xs font-semibold">
          {[
            { key: 'wifi', label: 'Wi-Fi' },
            { key: 'ac', label: 'AC' },
            { key: 'kitchen', label: 'Kitchen' },
            { key: 'attachedBath', label: 'Attached Bath' },
            { key: 'guardianApproved', label: 'Guardian-Approved (<18 safe)' },
          ].map((item) => (
            <label
              key={item.key}
              className="chip py-2 px-3 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={Boolean(form[item.key])}
                onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                className="w-4 h-4"
                style={{ accentColor: 'var(--pink)' }}
              />
              {tr(item.label)}
            </label>
          ))}
        </div>

        {/* Photo upload & preview */}
        <div className="space-y-2">
          <label className="btn-outline px-4 py-2 text-xs cursor-pointer">
            <ImagePlus className="w-4 h-4" style={{ color: 'var(--pink)' }} />
            {tr("Upload & preview room photos")}
            <input type="file" accept="image/*" multiple onChange={handlePhotoUpload} className="sr-only" />
          </label>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {tr("Your uploaded photos always show first — Google Maps photos are never forced onto your listing.")}
          </p>
          <div className="flex flex-wrap gap-2">
            {(form.imageSlots || []).map((slot, idx) => (
              <div key={idx} className="relative w-24 h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                <img src={resolveRoomPhoto(slot)} alt={tr(`Preview ${idx + 1}`)} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      imageSlots: prev.imageSlots.filter((_, i) => i !== idx),
                    }))
                  }
                  className="absolute top-1 right-1 p-0.5 rounded-full bg-navy/70 text-white cursor-pointer"
                  aria-label={tr("Remove photo")}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

          <label className="block text-xs font-bold">
            {tr("Nearby public landmark for directions (optional)")}
            <input className="block w-full mt-1 rounded-xl border px-3 py-2.5 font-normal"
              maxLength={90} value={form.publicLandmark}
              onChange={e => setForm({ ...form, publicLandmark: e.target.value })}
              placeholder={tr("Bus stop, campus gate or station")} />
            <span className="block mt-1 font-normal">{tr("Public on your listing. Leave out your home address and room number.")}</span>
          </label>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Description")}</label>
          <textarea
            rows={3}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder={tr("Describe natural light, desk space, nearby auto stands, and flatmate vibe...")}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm resize-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-outline px-4 py-2 text-xs cursor-pointer">
            {tr("Cancel")}
          </button>
          <button type="submit" className="btn-seal px-5 py-2 text-xs cursor-pointer">
            {tr(editingRoom ? 'Save Changes' : 'Publish Listing')}
          </button>
        </div>
      </form>
  )
}

export function PostListingModal({ isOpen, onClose, editingRoom }) {
  const { tr } = useLanguage()
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={tr(editingRoom ? 'Edit Room Listing' : 'Post a Room or PG Listing')}
      subtitle={tr("Keep exact residential street addresses & phone numbers private.")}
      maxWidth="max-w-2xl"
    >
      {isOpen && (
        <PostListingForm
          key={editingRoom?.id || 'new'}
          editingRoom={editingRoom}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}
