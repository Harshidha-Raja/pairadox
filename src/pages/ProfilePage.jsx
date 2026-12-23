import { RoommateDetails } from '../components/profile/RoommateDetails'
import { getDetails, profileIssue, detailsFromDraft } from '../lib/profileDetails'
import { useLanguage } from '../i18n/useLanguage'
import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Plus, X,
  Check,
  ShieldAlert,
  Sparkles,
  User,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { getFriendlyAvatarError, uploadAvatarBlob } from '../lib/avatars'
import { COLLEGES, INTEREST_OPTIONS, LOCALITIES, ROOM_TYPES } from '../data/quizQuestions'
import { calculateProfileCompletion, formatINR } from '../services/format'
import { Avatar } from '../components/ui/Avatar'
import { CompatibilityRing } from '../components/ui/CompatibilityRing'
import { PrivateContactCard } from '../components/profile/PrivateContactCard'

const STEPS = [
  { id: 0, title: 'Identity & Photo' },
  { id: 1, title: 'College & Story' },
  { id: 2, title: 'Budget & Space' },
  { id: 3, title: 'Interests & Intent' },
]

export function ProfilePage({ onComplete }) {
  const steps = onComplete ? STEPS.slice(0, 3) : STEPS
  const { tr } = useLanguage()
  const { currentUser, updateProfile, navigate, showToast } = useApp()
  const { user, profile, saveDetails, updateProfilePhotos } = useAuth()
  const [step, setStep] = useState(0)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [saving, setSaving] = useState(false)
  const [issue, setIssue] = useState(null)
  const [draft, setDraft] = useState(() => {
    const saved = getDetails(user)
    const photos = profile?.photos?.length ? profile.photos : profile?.avatar_url ? [profile.avatar_url] : []
    const displayName = profile?.display_name || user?.user_metadata?.display_name
    return {
      name: saved.name ?? (displayName === 'New student' ? '' : displayName || ''),
      age: saved.age ?? '',
      gender: saved.gender ?? profile?.gender ?? '',
      languages: saved.languages ?? profile?.languages ?? [],
      college: saved.college ?? '',
      course: saved.course ?? '',
      bio: saved.bio ?? '',
      locality: saved.locality ?? '',
      budgetMin: saved.budgetMin ?? 5000,
      budgetMax: saved.budgetMax ?? 8500,
      moveInDate: saved.moveInDate ?? '',
      roomType: saved.roomType ?? '',
      interests: saved.interests ?? [],
      lookingFor: currentUser.searchIntent || saved.lookingFor || 'both',
      photoUrl: photos[0] || '',
      photos,
      avatar: currentUser.avatar,
    }
  })

  const activeIssue = issue && (!issue[1] || issue[1] === profileIssue(draft)?.[1]) ? issue : null
  const invalidField = activeIssue?.[1]
  const errorFor = field => invalidField === field
    ? <p role="alert" className="profile-error" id="profile-error">{tr(activeIssue[2])}</p>
    : null
  const completion = calculateProfileCompletion({ ...currentUser, ...draft })

  const handlePhotoUpload = async e => {
    const file = e.target.files?.[0]
    e.target.value=''
    if (!file) return
    setUploadingPhoto(true)
    try {
      if (!file.type.startsWith('image/') || file.size>12*1024*1024) throw Error('Choose a supported image under 12 MB.')
      const bitmap=await createImageBitmap(file)
      const canvas=document.createElement('canvas')
      const scale=Math.min(1,720/Math.max(bitmap.width,bitmap.height))
      canvas.width=Math.round(bitmap.width*scale)
      canvas.height=Math.round(bitmap.height*scale)
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
      bitmap.close()

      // Signed-in students: upload to Supabase Storage & save URL in public.profiles.
      if (user?.id) {
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82))
        if (!blob) throw Error('Could not process this image.')

        const { url, error: uploadError } = await uploadAvatarBlob({ userId: user.id, blob })
        if (uploadError || !url) {
          showToast(getFriendlyAvatarError(uploadError), 'warning')
          return
        }

        const nextPhotos = [...draft.photos, url].slice(0, 3)
        const { error: saveError } = await updateProfilePhotos(nextPhotos)
        if (saveError) {
          showToast(getFriendlyAvatarError(saveError), 'warning')
          return
        }

        setDraft((prev) => ({ ...prev, photos: nextPhotos, photoUrl: nextPhotos[0] || '' }))
        showToast('Profile photo saved to your account!', 'success')
        return
      }

      const photo=canvas.toDataURL('image/webp',.8)
      setDraft(prev=>{
        const photos=[...prev.photos,photo].slice(0,3)
        return {...prev,photos,photoUrl:photos[0]}
      })
    } catch (err) {
      showToast(err?.message || 'Choose a supported image under 12 MB.', 'warning')
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleRemovePhoto = async (indexToRemove) => {
    const nextPhotos = draft.photos.filter((_, idx) => idx !== indexToRemove)
    setDraft((prev) => ({ ...prev, photos: nextPhotos, photoUrl: nextPhotos[0] || '' }))
    if (user?.id) {
      const { error } = await updateProfilePhotos(nextPhotos)
      if (error) {
        showToast(getFriendlyAvatarError(error), 'warning')
      } else {
        showToast('Profile photo removed.', 'info')
      }
    }
  }

  const toggleInterest = (tag) => {
    setDraft((prev) => ({
      ...prev,
      interests: prev.interests.includes(tag)
        ? prev.interests.filter((t) => t !== tag)
        : [...prev.interests, tag].slice(0, 7),
    }))
  }

  function showIssue(problem) {
    setStep(problem[0])
    setIssue(problem)
    requestAnimationFrame(() => {
      const field = document.getElementById(problem[1]) || document.getElementsByName(problem[1])[0]
      field?.focus({ preventScroll: true })
      field?.scrollIntoView({ block: 'center' })
    })
  }

  function goStep(next) {
    const problem = profileIssue(draft)
    if (next > step && problem && problem[0] < next) return showIssue(problem)
    setIssue(null)
    setStep(next)
    window.scrollTo(0, 0)
  }

  async function handleSave(goQuiz = false) {
    const problem = profileIssue(draft)
    if (problem) return showIssue(problem)
    setSaving(true)
    setIssue(null)
    try {
      const shared = await saveDetails(detailsFromDraft(draft))
      if (!shared) showToast('Saved to your account. Gender and languages will appear on matches after the database update.', 'info')
      else if (!onComplete) showToast('Profile saved!', 'success')
      if (!onComplete) updateProfile({ lookingFor: draft.lookingFor, searchIntent: draft.lookingFor })
      if (onComplete) onComplete()
      else if (goQuiz) navigate('quiz')
    } catch {
      setIssue([step, '', 'Could not save your profile. Check your connection and try again.'])
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="profile-form max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      {/* Header Banner */}
      <div className="surface-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <Avatar profile={{ ...currentUser, ...draft }} size={72} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {draft.name || tr('Your Profile')}
              </h1>
              {draft.age !== '' && Number(draft.age) < 18 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-lavender/20 text-lavender">
                  <ShieldAlert className="w-3 h-3" />
                  {tr("Guardian-Managed Flow")}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {tr("Fields marked * are required. Photos and bio are optional.")}
            </p>
          </div>
        </div>
        {!onComplete && <div className="flex items-center gap-4">
          <CompatibilityRing percentage={completion} size={64} strokeWidth={5.5} label={tr("Done")} />
          <button
            type="button"
            onClick={() => navigate('quiz')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold btn-water cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            {tr("Lifestyle Quiz")}
          </button>
        </div>}
      </div>

      {!onComplete && <PrivateContactCard />}

      {/* Stepper Progress */}
      <div className="space-y-3">
        <div className={onComplete ? "grid grid-cols-3 gap-2" : "grid grid-cols-2 sm:grid-cols-4 gap-2"}>
          {steps.map((s) => {
            const active = step === s.id
            const done = step > s.id
            return (
              <button
                key={s.id}
                type="button"
                disabled={saving || uploadingPhoto} aria-current={active ? "step" : undefined}
                onClick={() => goStep(s.id)}
                className={`flex flex-col sm:flex-row items-center gap-2 px-1 sm:px-3 py-2.5 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-ocean/10 border-ocean/40 text-ocean dark:text-cyan'
                    : done
                      ? 'bg-aqua/10 border-aqua/30 text-teal-700 dark:text-aqua'
                      : 'bg-white dark:bg-navy-card border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${done ? 'bg-aqua text-navy' : active ? 'bg-ocean text-white' : 'bg-slate-200 dark:bg-slate-700'}`}>
                  {done ? <Check className="w-3 h-3" /> : s.id + 1}
                </span>
                <span className="truncate">{tr(s.title)}</span>
              </button>
            )
          })}
        </div>
        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${((step + 1) / steps.length) * 100}%`,
              background: 'var(--pink)',
            }}
          />
        </div>
      </div>

      {/* Form Card */}
      <div key={step} className="step-card surface-card rounded-3xl p-5 sm:p-8 space-y-6">
        {step === 0 && (
          <div className="space-y-5">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <User className="w-5 h-5 text-fire" />
              {tr("Identity & Profile Picture")}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="name" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Display Name")} *</label>
                <input
                  type="text"
                  required id="name" name="name" aria-invalid={invalidField === "name"}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                />
                {errorFor("name")}
              </div>
              <div>
                <label htmlFor="age" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Age")} *</label>
                <input
                  type="number"
                  min={15}
                  max={35}
                  required id="age" name="age" aria-invalid={invalidField === "age"}
                  value={draft.age}
                  onChange={(e) => setDraft({ ...draft, age: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                />
                {errorFor("age")}
              </div>
            </div>

            <RoommateDetails draft={draft} setDraft={setDraft} errorFor={errorFor} invalidField={invalidField} />

            {draft.age !== '' && Number(draft.age) < 18 && (
              <div className="rounded-2xl bg-lavender/15 border border-lavender/35 p-4 text-xs text-slate-800 dark:text-slate-100 leading-relaxed">
                <strong>{tr("Under-18 Protection Active:")}</strong> {tr("Your account shows guardian- or institution-managed accommodation options and blocks direct contact with unknown adults.")}
              </div>
            )}

            <details open={!onComplete} className="photo-settings">
              <summary>{tr('Photos & avatar (optional)')}</summary>
              <div className="photo-row">
                <div className="photo-slots">
                  {[0,1,2].map(i=>draft.photos[i]?
                    <div key={i}>
                      <img src={draft.photos[i]} alt={tr('Profile photo '+(i+1))}/>
                      <button aria-label={tr('Remove photo '+(i+1))} onClick={() => handleRemovePhoto(i)}><X size={15}/></button>
                    </div>:
                    <label key={i}><Plus size={21}/>{tr(uploadingPhoto ? 'Uploading…' : 'Add photo')}
                      <input className="sr-only" type="file" accept="image/*" disabled={uploadingPhoto} onChange={handlePhotoUpload}/>
                    </label>)}
                </div>
                <div className="space-y-3">
                  <p className="text-sm">{tr("The first photo is your avatar. You can also keep the illustration.")}</p>
                  <p className="text-xs text-slate-500">{tr("Avatar colour")}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {['#ff3b6b', '#FF4757', '#FFB347', '#2563EB', '#22D3EE', '#2DD4BF', '#A78BFA'].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            avatar: { ...prev.avatar, ring: hex, shirt: hex },
                          }))
                        }
                        className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                          draft.avatar?.ring === hex ? 'scale-110 ring-2 ring-offset-2 ring-slate-900 dark:ring-white' : ''
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={tr(`Select accent color ${hex}`)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </details>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {tr("College & Personal Introduction")}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="college" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("College / University")} *</label>
                <select
                  required id="college" name="college" aria-invalid={invalidField === "college"}
                  value={draft.college}
                  onChange={(e) => setDraft({ ...draft, college: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="" disabled>{tr("Select your college")}</option>
                  {COLLEGES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                {errorFor("college")}
              </div>
              <div>
                <label htmlFor="course" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Course & Year")} *</label>
                <input
                  type="text"
                  required id="course" name="course" aria-invalid={invalidField === "course"}
                  value={draft.course}
                  onChange={(e) => setDraft({ ...draft, course: e.target.value })}
                  placeholder={tr("e.g. B.Tech CSE · 3rd Year")}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                />
                {errorFor("course")}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {tr("Short Personal Intro (")}{draft.bio.length}/280)
              </label>
              <textarea
                rows={4}
                maxLength={280}
                value={draft.bio}
                onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                placeholder={tr("Share your study vibe, morning routine, and what makes you a great roommate...")}
                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm resize-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                {tr("Privacy tip: Never share your phone number, private email, or exact door address in your bio.")}
              </p>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {tr("Preferred Area, Budget & Room Type")}
            </h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">{tr("Preferred General Locality")} *</label>
              {errorFor('locality')}
              <div id="locality" tabIndex={-1} role="group" aria-label={tr("Preferred General Locality")} className="flex flex-wrap gap-2">
                {LOCALITIES.map((loc) => (
                  <button
                    key={loc}
                    aria-pressed={draft.locality === loc}
                    type="button"
                    onClick={() => setDraft({ ...draft, locality: loc })}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                      draft.locality === loc
                        ? 'bg-ocean text-white border-ocean shadow-sm'
                        : 'bg-slate-50 dark:bg-navy border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {tr(loc)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <div className="flex justify-between text-xs font-bold mb-2">
                  <span className="text-slate-700 dark:text-slate-300">{tr("Min Monthly Budget")}</span>
                  {errorFor("budgetMin")}
                  <span className="text-ocean dark:text-cyan">{formatINR(draft.budgetMin)}</span>
                </div>
                <input
                  type="range"
                  min={3500}
                  max={14000}
                  step={500}
                  id="budgetMin" aria-label={tr("Min Monthly Budget")} value={draft.budgetMin}
                  onChange={(e) => {
                    const val = Number(e.target.value)
                    setDraft({ ...draft, budgetMin: val, budgetMax: Math.max(val, draft.budgetMax) })
                  }}
                  className="w-full roomsync-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold mb-2">
                  <span className="text-slate-700 dark:text-slate-300">{tr("Max Monthly Budget")}</span>
                  <span className="text-fire">{formatINR(draft.budgetMax)}</span>
                </div>
                <input
                  type="range"
                  min={4000}
                  max={18000}
                  step={500}
                  aria-label={tr("Max Monthly Budget")} value={draft.budgetMax}
                  onChange={(e) => {
                    const val = Number(e.target.value)
                    setDraft({ ...draft, budgetMax: val, budgetMin: Math.min(val, draft.budgetMin) })
                  }}
                  className="w-full roomsync-slider"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="moveInDate" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Target Move-In Date")} *</label>
                <input
                  type="date"
                  required id="moveInDate" name="moveInDate" aria-invalid={invalidField === "moveInDate"}
                  value={draft.moveInDate}
                  onChange={(e) => setDraft({ ...draft, moveInDate: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                />
                {errorFor("moveInDate")}
              </div>
              <div>
                <label htmlFor="roomType" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Preferred Room Type")} *</label>
                <select
                  required id="roomType" name="roomType" aria-invalid={invalidField === "roomType"}
                  value={draft.roomType}
                  onChange={(e) => setDraft({ ...draft, roomType: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="" disabled>{tr("Select a room type")}</option>
                  {ROOM_TYPES.map((rt) => <option key={rt} value={rt}>{tr(rt)}</option>)}
                </select>
                {errorFor("roomType")}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {tr("Hobbies, Interests & What You're Looking For")}
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">{tr("Looking for")}</label>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'room', label: 'A Room / PG' },
                  { id: 'roommate', label: 'A Roommate' },
                  { id: 'both', label: 'Both!' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, lookingFor: opt.id })}
                    className={`py-3 rounded-2xl text-sm font-bold border transition-all cursor-pointer ${
                      draft.lookingFor === opt.id
                        ? 'bg-fire text-white border-fire shadow-md'
                        : 'bg-slate-50 dark:bg-navy border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {tr(opt.label)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                {tr("Select up to 7 hobbies & interests (")}{draft.interests.length}/7)
              </label>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((tag) => {
                  const selected = draft.interests.includes(tag)
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleInterest(tag)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                        selected
                          ? 'bg-ocean/12 border-ocean text-ocean dark:bg-cyan/15 dark:border-cyan dark:text-cyan'
                          : 'bg-white dark:bg-navy border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                      }`}
                    >
                      {selected ? '✓ ' : ''}{tr(tag)}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {errorFor('')}
        {/* Navigation Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            disabled={step === 0 || saving || uploadingPhoto}
            onClick={() => goStep(step - 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {tr("Previous")}
          </button>
          <div className="flex items-center gap-2">
            {!onComplete && <button
              type="button" disabled={saving || uploadingPhoto}
              onClick={() => handleSave(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-bold text-ocean dark:text-cyan bg-ocean/10 dark:bg-cyan/10 hover:bg-ocean/20 transition-colors cursor-pointer"
            >
              {tr("Save Changes")}
            </button>}
            {step < steps.length - 1 ? (
              <button
                type="button"
                disabled={saving || uploadingPhoto} onClick={() => goStep(step + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold btn-fire cursor-pointer"
              >
                {tr("Next")}
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving || uploadingPhoto} onClick={() => handleSave(!onComplete)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold btn-water cursor-pointer"
              >
                {tr(saving ? "Saving…" : onComplete ? "Continue" : "Save & Take Quiz")}
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
