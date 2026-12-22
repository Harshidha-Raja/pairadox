import { useLanguage } from '../../i18n/useLanguage'

const choices = [['male', 'Male'], ['female', 'Female'], ['mixed', 'Mixed']]

export function GenderFilter({ value, onChange }) {
  const { tr } = useLanguage()
  return (
    <div className="gender-filter" role="group" aria-label={tr('Roommate gender')}>
      <span>{tr('Roommates')}</span>
      {choices.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {tr(label)}
        </button>
      ))}
    </div>
  )
}
