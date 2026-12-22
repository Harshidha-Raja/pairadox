export function formatINR(amount) {
  const num = Number(amount) || 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num)
}

export function formatDateShort(isoDate, locale = 'en') {
  if (!isoDate) return locale === 'hi' ? 'लचीला' : 'Flexible'
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return isoDate
  return date.toLocaleDateString(locale + '-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatRelativeTime(isoTimestamp, locale = 'en') {
  if (!isoTimestamp) return ''
  const now = Date.now()
  const ts = new Date(isoTimestamp).getTime()
  const diffSec = Math.max(0, Math.floor((now - ts) / 1000))
  if (diffSec < 60) return 'Just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDays = Math.floor(diffHr / 24)
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 30) return `${diffDays}d ago`
  return formatDateShort(isoTimestamp, locale)
}

export function formatClockTime(isoTimestamp, locale = 'en') {
  if (!isoTimestamp) return ''
  const date = new Date(isoTimestamp)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString(locale + '-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function maskEmail(email) {
  if (!email || !email.includes('@')) return 'Hidden for privacy'
  const [name, domain] = email.split('@')
  const visible = name.slice(0, 2)
  return `${visible}${'•'.repeat(Math.max(3, name.length - 2))}@${domain}`
}

export function calculateProfileCompletion(profile) {
  if (!profile) return 0
  const checks = [
    Boolean(profile.name?.trim()),
    Boolean(profile.avatar),
    Boolean(profile.college?.trim()),
    Boolean(profile.course?.trim()),
    Boolean(profile.bio?.trim() && profile.bio.trim().length >= 15),
    Boolean(profile.locality?.trim()),
    Boolean(profile.budgetMax >= 2500),
    Boolean(profile.moveInDate),
    Boolean(profile.roomType),
    Boolean(profile.interests?.length >= 2),
    Boolean(profile.lookingFor),
    Boolean(profile.lifestyle && Object.keys(profile.lifestyle).length >= 5),
  ]
  const done = checks.filter(Boolean).length
  return Math.round((done / checks.length) * 100)
}

export function monthsBetweenDates(dateA, dateB) {
  if (!dateA || !dateB) return 0
  const a = new Date(dateA)
  const b = new Date(dateB)
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0
  return Math.abs(Math.round((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24)))
}
