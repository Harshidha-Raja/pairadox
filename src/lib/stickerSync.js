import { IMPORTANCE_LEVELS, QUIZ_MAP } from '../data/quizQuestions'
import { supabase, supabaseConfigError } from './supabase'

const VALID_IMPORTANCE = new Set(IMPORTANCE_LEVELS.map((level) => level.id))
export const MAX_NOTE_LENGTH = 120

/**
 * Converts QuizPage state ({ lifestyle, importance }) into a Supabase text[] array.
 * Each entry uses "questionId:optionValue:importance", e.g. "sleep:early-bird:must-have".
 */
export function quizStateToStickers(lifestyle = {}, importance = {}) {
  const entries = []

  for (const [questionId, value] of Object.entries(lifestyle)) {
    const question = QUIZ_MAP[questionId]
    if (!question || !value) continue

    const isValidOption = question.options.some((opt) => opt.value === value)
    if (!isValidOption) continue

    const rawImportance = importance[questionId]
    const level = VALID_IMPORTANCE.has(rawImportance) ? rawImportance : 'flexible'
    entries.push(`${questionId}:${value}:${level}`)
  }

  return entries
}

/**
 * Converts a Supabase stickers text[] array back into { lifestyle, importance }.
 * Safely ignores invalid/unknown entries so bad data can never crash the quiz.
 */
export function stickersToQuizState(stickers = []) {
  const lifestyle = {}
  const importance = {}

  if (!Array.isArray(stickers)) {
    return { lifestyle, importance }
  }

  for (const entry of stickers) {
    if (typeof entry !== 'string') continue
    const [questionId, value, rawImportance] = entry.split(':')
    const question = QUIZ_MAP[questionId]
    if (!question || !value) continue

    const isValidOption = question.options.some((opt) => opt.value === value)
    if (!isValidOption) continue

    lifestyle[questionId] = value
    importance[questionId] = VALID_IMPORTANCE.has(rawImportance)
      ? rawImportance
      : 'flexible'
  }

  return { lifestyle, importance }
}

/**
 * Saves the signed-in student's sticker board and fridge note to public.profiles.
 * Uses the existing "update own profile" RLS policy (id = auth.uid()).
 */
export async function saveProfileStickers({ userId, lifestyle, importance, note }) {
  if (!supabase) {
    return { data: null, error: new Error(supabaseConfigError) }
  }
  if (!userId) {
    return { data: null, error: new Error('You must be logged in to save your stickers.') }
  }

  const stickers = quizStateToStickers(lifestyle, importance)
  const cleanNote = (note || '').slice(0, MAX_NOTE_LENGTH)

  return supabase
    .from('profiles')
    .update({
      stickers,
      note: cleanNote,
    })
    .eq('id', userId)
    .select('id, display_name, stickers, note, paused, created_at')
    .single()
}
