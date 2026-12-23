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
      college: COLLEGES[0],
      course: saved.course ?? '',
      bio: saved.bio ?? '',
      locality: saved.locality ?? '',
      localities: saved.localities?.length ? saved.localities : saved.locality ? [saved.locality] : [],
      budgetMin: saved.budgetMin ?? 5000,
      budgetMax: saved.budgetMax ?? 8500,
      moveInDate: saved.moveInDate ?? '',
      roomType: saved.roomType ?? '',
      roomTypes: saved.roomTypes?.length ? saved.roomTypes : saved.roomType ? [saved.roomType] : [],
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
      <div className="paper-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <Avatar profile={{ ...currentUser, ...draft }} size={72} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="display-title text-3xl sm:text-4xl" style={{ color: 'var(--text)' }}>
                {draft.name || tr('Your Profile')}
              </h1>
              {draft.age !== '' && Number(draft.age) < 18 && (
                <span
                  className="sticker-badge text-[11px]"
                  style={{ '--tilt': '-1.5deg', background: 'var(--pink-soft)', color: 'var(--text)' }}
                >
                  <ShieldAlert className="w-3 h-3" style={{ color: 'var(--pink)' }} />
                  {tr("Guardian-Managed Flow")}
                </span>
              )}
            </div>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {tr("Fields marked * are required. Photos and bio are optional.")}
            </p>
          </div>
        </div>
        {!onComplete && <div className="flex items-center gap-4">
          <CompatibilityRing percentage={completion} size={64} strokeWidth={5.5} label={tr("Done")} />
          <button
            type="button"
            onClick={() => navigate('quiz')}
            className="btn-seal px-4 py-2 text-xs cursor-pointer shrink-0"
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
                className="flex flex-col sm:flex-row items-center gap-2 px-1 sm:px-3 py-2.5 rounded-2xl text-xs font-bold border-2 cursor-pointer"
                style={
                  active
                    ? { background: 'var(--pink)', borderColor: 'var(--ink)', color: 'var(--ink)' }
                    : done
                      ? { background: 'var(--pink-soft)', borderColor: 'var(--pink)', color: 'var(--text)' }
                      : { background: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--text-muted)' }
                }
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
                  style={
                    done
                      ? { background: 'var(--pink)', color: 'var(--ink)' }
                      : active
                        ? { background: 'var(--ink)', color: 'var(--cream)' }
                        : { background: 'var(--surface-2)', color: 'var(--text-muted)' }
                  }
                >
                  {done ? <Check className="w-3 h-3" /> : s.id + 1}
                </span>
                <span className="truncate">{tr(s.title)}</span>
              </button>
            )
          })}
        </div>
        <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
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
      <div key={step} className="step-card paper-card p-5 sm:p-8 space-y-6">
        {step === 0 && (
          <div className="space-y-5">
            <h2 className="font-display text-xl font-extrabold flex items-center gap-2" style={{ color: 'var(--text)' }}>
              <User className="w-5 h-5" style={{ color: 'var(--pink)' }} />
              {tr("Identity & Profile Picture")}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="name" className="block text-xs font-bold mb-1" style={{ color: 'var(--text)' }}>{tr("Display Name")} *</label>
                <input
                  type="text"
                  required id="name" name="name" aria-invalid={invalidField === "name"}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border-2 text-sm"
                  style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
                />
                {errorFor("name")}
              </div>
              <div>
                <label htmlFor="age" className="block text-xs font-bold mb-1" style={{ color: 'var(--text)' }}>{tr("Age")} *</label>
                <input
                  type="number"
                  min={15}
                  max={35}
                  required id="age" name="age" aria-invalid={invalidField === "age"}
                  value={draft.age}
                  onChange={(e) => setDraft({ ...draft, age: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border-2 text-sm"
                  style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
                />
                {errorFor("age")}
              </div>
            </div>

            <RoommateDetails draft={draft} setDraft={setDraft} errorFor={errorFor} invalidField={invalidField} />

            {draft.age !== '' && Number(draft.age) < 18 && (
              <div
                className="rounded-2xl border-2 p-4 text-xs leading-relaxed"
                style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink)', color: 'var(--text)' }}
              >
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
            <h2 className="font-display text-xl font-extrabold" style={{ color: 'var(--text)' }}>
              {tr("Course & Personal Introduction")}
            </h2>
            <div>
              <label htmlFor="course" className="block text-xs font-bold mb-1" style={{ color: 'var(--text)' }}>
                {tr("Course & Year")} * <span className="font-normal" style={{ color: 'var(--text-muted)' }}>({tr("SRM IST Kattankulathur")})</span>
              </label>
              <input
                type="text"
                required id="course" name="course" aria-invalid={invalidField === "course"}
                value={draft.course}
                onChange={(e) => setDraft({ ...draft, course: e.target.value })}
                placeholder={tr("e.g. B.Tech CSE · 3rd Year")}
                className="w-full px-4 py-2.5 rounded-xl border-2 text-sm"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
              />
              {errorFor("course")}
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
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text)' }}>
                {tr("Preferred Areas")} * <span className="font-normal" style={{ color: 'var(--text-muted)' }}>({tr("choose one or more")})</span>
              </label>
              {errorFor('locality')}
              <div id="locality" tabIndex={-1} role="group" aria-label={tr("Preferred Areas")} className="flex flex-wrap gap-2 mt-1.5">
                {LOCALITIES.map((loc) => {
                  const selected = draft.localities.includes(loc)
                  return (
                    <button
                      key={loc}
                      aria-pressed={selected}
                      type="button"
                      onClick={() => {
                        const next = selected
                          ? draft.localities.filter((l) => l !== loc)
                          : [...draft.localities, loc]
                        setDraft({ ...draft, localities: next, locality: next[0] || '' })
                      }}
                      className={`chip py-2 px-4 text-sm cursor-pointer ${selected ? 'is-on' : ''}`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                      {tr(loc)}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <div className="flex justify-between text-xs font-bold mb-2">
                  <span style={{ color: 'var(--text)' }}>{tr("Min Monthly Budget")}</span>
                  {errorFor("budgetMin")}
                  <span style={{ color: 'var(--pink)' }}>{formatINR(draft.budgetMin)}</span>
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
                  <span style={{ color: 'var(--text)' }}>{tr("Max Monthly Budget")}</span>
                  <span style={{ color: 'var(--pink)' }}>{formatINR(draft.budgetMax)}</span>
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
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text)' }}>
                  {tr("Preferred Room Types")} * <span className="font-normal" style={{ color: 'var(--text-muted)' }}>({tr("choose one or more")})</span>
                </label>
                {errorFor("roomType")}
                <div id="roomType" tabIndex={-1} role="group" aria-label={tr("Preferred Room Types")} className="flex flex-wrap gap-2 mt-1.5">
                  {ROOM_TYPES.map((rt) => {
                    const selected = draft.roomTypes.includes(rt)
                    return (
                      <button
                        key={rt}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          const next = selected
                            ? draft.roomTypes.filter((item) => item !== rt)
                            : [...draft.roomTypes, rt]
                          setDraft({ ...draft, roomTypes: next, roomType: next[0] || '' })
                        }}
                        className={`chip py-1.5 px-3 text-xs cursor-pointer ${selected ? 'is-on' : ''}`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" />}
                        {tr(rt)}
                      </button>
                    )
                  })}
                </div>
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
                    className={`py-3 rounded-2xl text-sm font-bold cursor-pointer ${
                      draft.lookingFor === opt.id ? 'btn-seal' : 'btn-outline'
                    }`}
                  >
                    {tr(opt.label)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-2" style={{ color: 'var(--text)' }}>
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
                      className={`chip py-1.5 px-3.5 text-xs cursor-pointer ${selected ? 'is-on' : ''}`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                      {tr(tag)}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {errorFor('')}
        {/* Navigation Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t" style={{ borderColor: 'var(--line)' }}>
          <button
            type="button"
            disabled={step === 0 || saving || uploadingPhoto}
            onClick={() => goStep(step - 1)}
            className="btn-outline px-4 py-2 text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {tr("Previous")}
          </button>
          <div className="flex items-center gap-2">
            {!onComplete && <button
              type="button" disabled={saving || uploadingPhoto}
              onClick={() => handleSave(false)}
              className="btn-outline px-4 py-2 text-sm cursor-pointer"
            >
              {tr("Save Changes")}
            </button>}
            {step < steps.length - 1 ? (
              <button
                type="button"
                disabled={saving || uploadingPhoto} onClick={() => goStep(step + 1)}
                className="btn-seal px-5 py-2 text-sm cursor-pointer"
              >
                {tr("Next")}
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving || uploadingPhoto} onClick={() => handleSave(!onComplete)}
                className="btn-seal px-5 py-2 text-sm cursor-pointer"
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
