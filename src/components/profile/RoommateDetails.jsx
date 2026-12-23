import { useState } from 'react'
import { Check, Globe2, Plus, X } from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage'
import { languageOptions, validLanguage } from '../../lib/profileDetails'

export function RoommateDetails({ draft, setDraft, errorFor, invalidField }) {
  const { tr } = useLanguage()
  const [custom, setCustom] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const options = expanded ? languageOptions : languageOptions.slice(0, 8)
  const selected = draft.languages

  function toggle(language) {
    setDraft(prev => ({
      ...prev,
      languages: prev.languages.includes(language)
        ? prev.languages.filter(item => item !== language)
        : [...prev.languages, language],
    }))
  }

  function addLanguage() {
    if (selected.length >= 40) return
    const name = custom.trim().replace(/\s+/g, ' ')
    if (!validLanguage(name)) {
      setInvalid(true)
      return
    }
    const all = [...languageOptions, ...selected]
    const match = all.find(item => [item, tr(item)].some(label => label.toLowerCase() === name.toLowerCase()))
    if (!selected.includes(match)) toggle(match || name)
    setCustom('')
    setInvalid(false)
  }

  return <>
    <label className="block text-sm font-bold">
      {tr('Gender')} *
      <select required name="gender" aria-invalid={invalidField === "gender"} className="block w-full px-4 py-2.5 mt-2 rounded-xl border bg-white dark:bg-navy"
        value={draft.gender} onChange={e => setDraft({ ...draft, gender: e.target.value })}>
        <option value="" disabled>{tr('Select gender')}</option>
        <option value="male">{tr('Male')}</option>
        <option value="female">{tr('Female')}</option>
        <option value="private">{tr('Prefer not to say')}</option>
      </select>
    </label>
    {errorFor("gender")}
    <fieldset className="spoken" aria-invalid={invalidField === "languages"} id="languages" tabIndex={-1}>
      <legend><Globe2 size={17} /> {tr('Languages you speak')} *</legend>
      <p>{tr('Pick all that apply. Your choices appear on your match card.')}</p>
      {errorFor("languages")}
      <div className="language-choices">
        {[...new Set([...options, ...selected])].map(language => {
          const active = selected.includes(language)
          return <button key={language} type="button" aria-pressed={active} onClick={() => toggle(language)}
            disabled={!active && selected.length >= 40}>
            {active && (languageOptions.includes(language) ? <Check size={14} /> : <X size={14} />)}
            {languageOptions.includes(language) ? tr(language) : language}
          </button>
        })}
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {tr(expanded ? 'Show fewer' : 'More languages')}
        </button>
      </div>
      <div className="language-add">
        <input maxLength={40} value={custom} aria-label={tr('Another language')} placeholder={tr('Another language')}
          onChange={e => { setCustom(e.target.value); setInvalid(false) }}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); addLanguage() }
          }} />
        <button type="button" disabled={!custom.trim() || selected.length >= 40} onClick={addLanguage}>
          <Plus size={16} /> {tr('Add')}
        </button>
      </div>
      {invalid && <p role="alert">{tr('Enter a language name without numbers or contact details.')}</p>}
    </fieldset>
  </>
}
