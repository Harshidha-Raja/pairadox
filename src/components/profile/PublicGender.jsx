import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../i18n/useLanguage'
import { supabase } from '../../lib/supabase'

// The real profile is separate from the device's sample roommate.
export function PublicGender() {
  const { user } = useAuth()
  const { tr } = useLanguage()
  const [saved, setSaved] = useState(null)
  const [choice, setChoice] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const id = user?.id

  useEffect(() => {
    if (!id || !supabase) return
    let active = true
    supabase.from('profiles').select('gender').eq('id', id).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error || !data) {
          setError('This field will be available when profile sharing is enabled.')
          return
        }
        setChoice(data.gender || '')
        setSaved(data.gender || '')
      })
    return () => { active = false }
  }, [id])

  async function save() {
    setBusy(true)
    setError('')
    try {
      const { error } = await supabase.from('profiles')
        .update({ gender: choice || null }).eq('id', id).select('gender').single()
      if (error) throw error
      setSaved(choice)
    } catch {
      setError('Could not save gender. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="surface-card p-5 rounded-3xl space-y-3">
      <label className="block text-sm font-bold">
        {tr('Gender for roommate searches (optional)')}
        <select className="block w-full px-4 py-2.5 mt-2 rounded-xl border bg-white dark:bg-navy"
          disabled={busy || saved === null} value={choice} onChange={e => setChoice(e.target.value)}>
          <option value="">{tr('Prefer not to say')}</option>
          <option value="male">{tr('Male')}</option>
          <option value="female">{tr('Female')}</option>
        </select>
      </label>
      <p role="status" className="text-xs">{tr(error || 'Choose a gender only if you want to appear in gender-specific searches.')}</p>
      {saved !== null && choice !== saved && (
        <button type="button" className="btn-fire rounded-xl py-2 px-4" disabled={busy} onClick={save}>
          {tr(busy ? 'Saving…' : 'Save Changes')}
        </button>
      )}
    </section>
  )
}
