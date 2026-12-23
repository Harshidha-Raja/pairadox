import { QUIZ_MAP, getOptionLabel } from '../data/quizQuestions'

// Pick-one sections where differing choices immediately score 0.
const DEALBREAKER_SECTIONS = new Set(['smoking'])

function isOppositeChoice(questionId, valA, valB) {
  const opts = QUIZ_MAP[questionId]?.options || []
  if (opts.length < 3 || !valA || !valB) return false
  const idxA = opts.findIndex((o) => o.value === valA)
  const idxB = opts.findIndex((o) => o.value === valB)
  if (idxA === -1 || idxB === -1) return false
  return Math.abs(idxA - idxB) === opts.length - 1
}

/**
 * Splits a stored sticker entry ("questionId:value:importance") into parts.
 * Also handles 2-part entries ("questionId:value") and plain strings safely.
 */
export function parseSticker(entry) {
  if (typeof entry !== 'string' || !entry.trim()) return null
  const [questionId, value, importance] = entry.split(':')
  if (!questionId || !value) {
    return { raw: entry, questionId: entry, value: entry, key: entry, importance: 'flexible' }
  }
  return {
    raw: entry,
    questionId,
    value,
    key: `${questionId}:${value}`,
    importance: importance || 'flexible',
  }
}

/**
 * Returns a short student-friendly label for a sticker, e.g. "Sleep: Early Bird".
 */
export function formatStickerLabel(entry) {
  const parsed = typeof entry === 'string' ? parseSticker(entry) : entry
  if (!parsed) return ''
  const question = QUIZ_MAP[parsed.questionId]
  if (!question) {
    return parsed.questionId === parsed.value
      ? parsed.value
      : `${parsed.questionId}: ${parsed.value}`
  }
  return `${question.category}: ${getOptionLabel(parsed.questionId, parsed.value)}`
}

/**
 * Computes a simple, explainable match score between two sticker arrays:
 *   score = round((shared stickers / larger sticker count) * 100)
 *
 * Dealbreaker rule:
 *   If both people picked a sticker in a dealbreaker section (smoking) and differ,
 *   the score is 0.
 */
export function calculateMatchScore(myStickers = [], theirStickers = []) {
  const mine = (Array.isArray(myStickers) ? myStickers : []).map(parseSticker).filter(Boolean)
  const theirs = (Array.isArray(theirStickers) ? theirStickers : []).map(parseSticker).filter(Boolean)

  const myMap = new Map(mine.map((item) => [item.questionId, item]))
  const theirMap = new Map(theirs.map((item) => [item.questionId, item]))

  // 1. Check dealbreakers first (e.g. smoking mismatch).
  for (const section of DEALBREAKER_SECTIONS) {
    const a = myMap.get(section)
    const b = theirMap.get(section)
    if (a && b && a.value !== b.value) {
      return {
        score: 0,
        dealbreaker: true,
        dealbreakerReason: `Different ${section} preference`,
        sharedStickers: [],
        mustHaveConflicts: [],
        theirStickers: theirs,
      }
    }
  }

  // 2. Count exact shared stickers (same question + same chosen option).
  const myKeys = new Set(mine.map((item) => item.key))
  const sharedStickers = theirs.filter((item) => myKeys.has(item.key))

  // 3. Check "must-have" and "important" differences.
  //    Opposite choices on any Must-have immediately drop score to 0.
  const mustHaveConflicts = []
  let penalty = 0
  let mustHaveDealbreaker = null
  for (const [questionId, a] of myMap.entries()) {
    const b = theirMap.get(questionId)
    if (!b || a.value === b.value) continue
    const category = QUIZ_MAP[questionId]?.category || questionId
    if (a.importance === 'must-have' || b.importance === 'must-have') {
      mustHaveConflicts.push(category)
      if (isOppositeChoice(questionId, a.value, b.value)) {
        mustHaveDealbreaker = `Opposite on must-have: ${category}`
      } else {
        penalty += 35
      }
    } else if (a.importance === 'important' || b.importance === 'important') {
      penalty += 8
    }
  }

  // 4. Shared stickers divided by the larger sticker count, as a percentage.
  const largerCount = Math.max(mine.length, theirs.length)
  if (mustHaveDealbreaker) {
    return {
      score: 0,
      dealbreaker: true,
      dealbreakerReason: mustHaveDealbreaker,
      sharedStickers,
      mustHaveConflicts,
      theirStickers: theirs,
    }
  }
  const rawScore = largerCount === 0
    ? 0
    : Math.round((sharedStickers.length / largerCount) * 100)
  const score = Math.max(0, rawScore - penalty)

  return {
    score,
    dealbreaker: false,
    dealbreakerReason: null,
    sharedStickers,
    mustHaveConflicts,
    theirStickers: theirs,
  }
}

/**
 * Scores and sorts all other student profiles from highest match percentage to lowest.
 */
export function rankMatches(myProfile, otherProfiles = []) {
  const myStickers = myProfile?.stickers || []

  return otherProfiles
    .map((candidate) => ({
      profile: candidate,
      match: calculateMatchScore(myStickers, candidate.stickers || []),
    }))
    .sort((a, b) => {
      if (b.match.score !== a.match.score) return b.match.score - a.match.score
      return b.match.sharedStickers.length - a.match.sharedStickers.length
    })
}
