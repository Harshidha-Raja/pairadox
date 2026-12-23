import { COLLEGES, LOCALITIES, ROOM_TYPES } from '../data/quizQuestions.js'

export const languageOptions = [
  'English', 'Hindi', 'Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Bengali', 'Marathi',
  'Gujarati', 'Punjabi', 'Urdu', 'Odia', 'Assamese', 'Nepali', 'French', 'Spanish',
]

export function validLanguage(value) {
  return typeof value === 'string' && value.trim().length <= 40 &&
    /^[\p{L}][\p{L}\p{M} .’'()-]*$/u.test(value.trim())
}

// One validation path for the profile wizard and the signed-in route guard.
export function profileIssue(data = {}) {
  if (typeof data.name !== 'string' || data.name.trim().length < 2)
    return [0, 'name', 'Enter your display name (at least 2 characters).']
  if (!Number.isInteger(Number(data.age)) || data.age < 15 || data.age > 35)
    return [0, 'age', 'Enter an age between 15 and 35.']
  if (!['male', 'female', 'private'].includes(data.gender))
    return [0, 'gender', 'Choose a gender or select Prefer not to say.']
  if (!Array.isArray(data.languages) || !data.languages.length || data.languages.length > 40 ||
      !data.languages.every(validLanguage))
    return [0, 'languages', 'Select at least one language you speak.']
  if (!COLLEGES.includes(data.college)) return [1, 'college', 'Select your college.']
  if (typeof data.course !== 'string' || !data.course.trim()) return [1, 'course', 'Enter your course and year.']
  if (!LOCALITIES.includes(data.locality)) return [2, 'locality', 'Select your preferred area.']
  if (!(data.budgetMin >= 3500 && data.budgetMin <= 14000 && data.budgetMax >= 4000 && data.budgetMax <= 18000 && Number(data.budgetMin) <= Number(data.budgetMax)))
    return [2, 'budgetMin', 'Check your monthly budget range.']
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.moveInDate) || !Number.isFinite(Date.parse(data.moveInDate)))
    return [2, 'moveInDate', 'Choose a move-in date.']
  if (!ROOM_TYPES.includes(data.roomType)) return [2, 'roomType', 'Select a room type.']
  return null
}

export function getDetails(user) {
  const data = user?.user_metadata?.pairadox_profile
  if (!data || typeof data !== 'object') return {}
  // Account metadata is editable outside the app as well.
  const text = key => typeof data[key] === 'string' ? data[key] : ''
  return {
    name: text('name'), age: Number.isInteger(data.age) ? data.age : '',
    languages: Array.isArray(data.languages) ? data.languages.filter(validLanguage) : [],
    gender: text('gender'), college: text('college'), course: text('course'), bio: text('bio'),
    locality: text('locality'), moveInDate: text('moveInDate'), roomType: text('roomType'),
    budgetMin: Number(data.budgetMin) || undefined, budgetMax: Number(data.budgetMax) || undefined,
    lookingFor: text('lookingFor'), avatarColor: text('avatarColor'),
    interests: Array.isArray(data.interests) ? data.interests.filter(item => typeof item === 'string') : [],
  }
}

export function detailsFromDraft(draft) {
  return {
    name: draft.name.trim(), age: Number(draft.age), gender: draft.gender,
    languages: draft.languages, college: draft.college, course: draft.course.trim(),
    bio: draft.bio.trim(), locality: draft.locality, budgetMin: draft.budgetMin, budgetMax: draft.budgetMax,
    moveInDate: draft.moveInDate, roomType: draft.roomType, interests: draft.interests,
    lookingFor: draft.lookingFor, avatarColor: draft.avatar?.ring,
  }
}

// Keep older installations usable during a rolling schema upgrade.
export async function queryWithOptionalFields(query) {
  const columns = ['avatar_url', 'photos', 'gender', 'languages']
  const base = 'id, display_name, stickers, note, paused, created_at'
  for (;;) {
    const result = await query([base, ...columns].join(', '))
    if (!['42703', 'PGRST204'].includes(result.error?.code)) return result
    const missing = columns.findIndex(key => result.error.message?.includes(key))
    if (missing === -1) return result
    columns.splice(missing, 1)
  }
}
