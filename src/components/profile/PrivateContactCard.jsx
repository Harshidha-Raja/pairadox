import { useLanguage } from '../../i18n/useLanguage'
import { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Lock, Phone } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import {
  fetchContact,
  getFriendlyConnectionError,
  saveOwnContact,
} from '../../lib/connections'

/**
 * Private phone number editor stored ONLY in public.contacts.
 * RLS ensures only you or an accepted connection can read this number.
 */
export function PrivateContactCard() {
  const { tr } = useLanguage()
  const { user } = useAuth()
  const { showToast } = useApp()
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(Boolean(user?.id))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (!user?.id) return
    let active = true
    fetchContact(user.id).then(({ data, error: fetchError }) => {
      if (!active) return
      if (fetchError) {
        setError(getFriendlyConnectionError(fetchError))
      } else {
        setPhone(data?.phone || '')
      }
      setLoading(false)
    })
    return () => { active = false }
  }, [user?.id])

  if (!user) return null

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSaved(false)

    const cleaned = phone.trim()
    if (cleaned && cleaned.replace(/\D/g, '').length < 7) {
      setError('Please enter a valid phone number (at least 7 digits), or leave it blank to remove.')
      return
    }

    setSaving(true)
    const { error: saveError } = await saveOwnContact({
      userId: user.id,
      phone: cleaned,
    })
    setSaving(false)

    if (saveError) {
      setError(getFriendlyConnectionError(saveError))
      return
    }

    setSaved(true)
    showToast('Private contact number saved.', 'success')
  }

  return (
    <section className="paper-card p-5 sm:p-6 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-extrabold flex items-center gap-2" style={{ color: 'var(--text)' }}>
            <Phone className="w-4 h-4" style={{ color: 'var(--pink)' }} />
            {tr("Private Contact Number")}
          </h2>
          <p className="text-xs mt-1 flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
            <Lock className="w-3.5 h-3.5 shrink-0" />
            {tr("Stored in Supabase contacts table. Hidden until both students accept a connect request.")}
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="tel"
          value={phone}
          disabled={loading || saving}
          onChange={(e) => {
            setSaved(false)
            setPhone(e.target.value)
          }}
          placeholder={tr("e.g. +91 98765 43210")}
          className="flex-1 px-4 py-2.5 rounded-xl border-2 text-sm"
          style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
        />
        <button
          type="submit"
          disabled={loading || saving}
          className="btn-seal px-5 py-2.5 text-xs cursor-pointer"
        >
          {tr(saving ? 'Saving…' : 'Save number')}
        </button>
      </form>

      {saved && (
        <p role="status" className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--pink)' }}>
          <CheckCircle2 className="w-4 h-4" />
          {tr("Saved securely. Only accepted connections can see this number.")}
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs font-semibold flex items-start gap-1.5" style={{ color: 'var(--pink-deep)' }}>
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{tr(error)}</span>
        </p>
      )}
    </section>
  )
}
