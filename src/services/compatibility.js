import { CORE_CATEGORY_IDS, QUIZ_QUESTIONS, getOptionLabel } from '../data/quizQuestions'
import { monthsBetweenDates } from './format'

/**
 * Explainable RoomSync Compatibility Engine (pure client-side demo logic).
 *
 * Scoring spec:
 *  - 5 core categories: sleeping schedule, noise tolerance, cleanliness,
 *    guest preferences, grocery sharing.
 *  - Exact match on a core category = 20 points (max 100%).
 *  - Pre-filters checked before ranking: budget overlap, move-in date closeness,
 *    locality match, and BOTH users' `must-have` requirements.
 *  - Additional 8 categories are returned for deep comparison & future weighted matching.
 *
 * Disclaimer: Score measures questionnaire agreement and cannot guarantee successful shared living.
 */

function isOppositeChoice(question, valA, valB) {
  const opts = question?.options || []
  if (opts.length < 3 || !valA || !valB) return false
  const idxA = opts.findIndex((o) => o.value === valA)
  const idxB = opts.findIndex((o) => o.value === valB)
  if (idxA === -1 || idxB === -1) return false
  return Math.abs(idxA - idxB) === opts.length - 1
}

export function calculateCompatibility(userA, userB) {
  if (!userA || !userB) {
    return null
  }

  const lifestyleA = userA.lifestyle || {}
  const lifestyleB = userB.lifestyle || {}
  const impA = userA.importance || {}
  const impB = userB.importance || {}

  let coreScore = 0
  let penalty = 0
  let hasDealbreaker = false
  let dealbreakerReason = null
  const coreBreakdown = []
  const matchingPreferences = []
  const differences = []
  const potentialConflicts = []
  const mustHaveConflicts = []
  const suggestedQuestions = []

  // Check ALL 15 categories; award 20 pts strictly for each of the 5 core matches.
  // Must-have conflicts heavily penalize compatibility (0% when opposite choices clash).
  for (const question of QUIZ_QUESTIONS) {
    const valA = lifestyleA[question.id]
    const valB = lifestyleB[question.id]
    const importanceA = impA[question.id] || 'flexible'
    const importanceB = impB[question.id] || 'flexible'
    const isMatch = Boolean(valA && valB && valA === valB)

    const entry = {
      id: question.id,
      category: question.category,
      isCore: question.isCore,
      valA,
      valB,
      labelA: getOptionLabel(question.id, valA),
      labelB: getOptionLabel(question.id, valB),
      importanceA,
      importanceB,
      isMatch,
      points: question.isCore ? (isMatch ? 20 : 0) : null,
      maxPoints: question.isCore ? 20 : null,
    }

    if (question.isCore) {
      if (isMatch) coreScore += 20
      coreBreakdown.push(entry)
    }

    if (isMatch) {
      matchingPreferences.push(entry)
    } else if (valA && valB) {
      differences.push(entry)

      const isMustHave = importanceA === 'must-have' || importanceB === 'must-have'
      const isImportant = importanceA === 'important' || importanceB === 'important'
      const opposite = isOppositeChoice(question, valA, valB)

      if (isMustHave) {
        if (opposite) {
          hasDealbreaker = true
          if (!dealbreakerReason) dealbreakerReason = `Opposite choice on must-have: ${question.category}`
        } else {
          penalty += 35
        }
        mustHaveConflicts.push({
          ...entry,
          isOpposite: opposite,
          reason:
            importanceA === 'must-have' && importanceB === 'must-have'
              ? 'Both marked this as Must-have'
              : importanceA === 'must-have'
                ? 'Marked Must-have by you'
                : `Marked Must-have by ${userB.name?.split(' ')[0] || 'them'}`,
        })
      } else if (isImportant) {
        penalty += 8
      }

      if (question.isCore || isMustHave || isImportant) {
        potentialConflicts.push({
          ...entry,
          severity: isMustHave ? 'high' : question.isCore ? 'medium' : 'low',
        })
      }

      // Context-aware discussion prompts
      const promptMap = {
        sleep: 'What lights-off time feels fair on weeknights vs weekends?',
        wake: 'How should we stagger morning alarms and washroom time?',
        cleanliness: 'Are you cool with a quick daily desk reset plus a Sunday deep clean?',
        study: 'Would headphones and a desk lamp work if one of us studies late?',
        noise: 'When should we switch from speakers to headphones?',
        food: 'Should we keep separate shelves or utensils for veg/non-veg meals?',
        guests: 'How much advance notice do you prefer before friends come over?',
        social: 'Do you picture more independent quiet time or weekly flatmate hangouts?',
        privacy: 'Which shared basics are fine to borrow vs always ask first?',
        pets: 'How do you handle pet visits or allergies in common spaces?',
        ac: 'Can we agree on an AC timer temperature and electricity bill split?',
        groceries: 'Should we split essentials (water, milk, spices) and keep snacks separate?',
        chores: 'Would a weekly chore wheel or splitting a maid work better for us?',
      }
      if (promptMap[question.id]) {
        suggestedQuestions.push({
          category: question.category,
          question: promptMap[question.id],
          isCore: question.isCore,
        })
      }
    }
  }

  // Hard requirement pre-checks (budget overlap, move-in date closeness, locality, must-haves)
  const budgetOverlap =
    (userA.budgetMin ?? 0) <= (userB.budgetMax ?? Infinity) &&
    (userB.budgetMin ?? 0) <= (userA.budgetMax ?? Infinity)

  const moveInDiffDays = monthsBetweenDates(userA.moveInDate, userB.moveInDate)
  const moveInCompatible = !userA.moveInDate || !userB.moveInDate || moveInDiffDays <= 45

  const localityMatch =
    Boolean(userA.locality && userB.locality) &&
    userA.locality.toLowerCase() === userB.locality.toLowerCase()

  const nearbyLocalities = {
    kattankulathur: ['potheri'],
    potheri: ['kattankulathur', 'guduvanchery'],
    guduvanchery: ['potheri', 'urapakkam'],
    urapakkam: ['guduvanchery'],
  }
  const localityAdjacent =
    localityMatch ||
    Boolean(nearbyLocalities[userA.locality?.toLowerCase()]?.includes(userB.locality?.toLowerCase()))

  const passesHardFilters = budgetOverlap && moveInCompatible && mustHaveConflicts.length === 0

  const secondaryBreakdown = QUIZ_QUESTIONS.filter((q) => !CORE_CATEGORY_IDS.includes(q.id)).map(
    (q) => ({
      id: q.id,
      category: q.category,
      labelA: getOptionLabel(q.id, lifestyleA[q.id]),
      labelB: getOptionLabel(q.id, lifestyleB[q.id]),
      isMatch: Boolean(lifestyleA[q.id] && lifestyleB[q.id] && lifestyleA[q.id] === lifestyleB[q.id]),
      importanceA: impA[q.id] || 'flexible',
      importanceB: impB[q.id] || 'flexible',
    })
  )

  const finalPercentage = hasDealbreaker ? 0 : Math.max(0, coreScore - penalty)

  return {
    percentage: finalPercentage,
    rawPercentage: coreScore,
    penalty,
    hasDealbreaker,
    dealbreakerReason,
    coreMatchesCount: coreScore / 20,
    coreTotal: 5,
    coreBreakdown,
    secondaryBreakdown,
    matchingPreferences,
    differences,
    potentialConflicts,
    mustHaveConflicts,
    suggestedQuestions: suggestedQuestions.slice(0, 5),
    preChecks: {
      budgetOverlap,
      moveInCompatible,
      moveInDiffDays,
      localityMatch,
      localityAdjacent,
      passesMustHaves: mustHaveConflicts.length === 0,
      passesHardFilters,
    },
    disclaimer:
      '5 core categories × 20 pts. Opposite choices on any Must-have drop the score to 0%; other Must-have differences subtract 35 pts.',
  }
}

export function calculateGroupCompatibility(members) {
  const pairs = []
  let totalScore = 0
  let totalMustHaveConflicts = 0

  for (let i = 0; i < members.length; i++) {
    for (let j = i + 1; j < members.length; j++) {
      const result = calculateCompatibility(members[i], members[j])
      pairs.push({
        a: members[i],
        b: members[j],
        result,
      })
      totalScore += result?.percentage ?? 0
      totalMustHaveConflicts += result?.mustHaveConflicts?.length ?? 0
    }
  }

  const averageScore = pairs.length ? Math.round(totalScore / pairs.length) : 0
  return {
    pairs,
    averageScore,
    totalMustHaveConflicts,
    lowestPair: pairs.length
      ? pairs.reduce((min, p) => (p.result.percentage < min.result.percentage ? p : min), pairs[0])
      : null,
  }
}
