/**
 * Deterministic AI-style Match Insights Generator (Simulated AI — no external LLM API).
 * Clearly labeled in the UI as "Simulated AI Insight".
 */

const COMPROMISE_TEMPLATES = {
  sleep: 'Agree on a soft bedside desk lamp and blackout eye mask after midnight so both routines stay comfortable.',
  noise: 'Pick a shared quiet window (e.g., 11:00 PM–7:00 AM) and switch to headphones whenever calls or music overlap.',
  cleanliness: 'Set a quick 5-minute daily surface reset and split a weekly deep-clean day so neither person feels frustrated.',
  guests: 'Send a quick message 3 hours before inviting friends over, and designate exam weeks as guest-free.',
  groceries: 'Share essentials like drinking water cans, milk, and spices while keeping personal snacks labeled separately.',
  food: 'Designate separate fridge shelves and wash cookware right after meals to keep the kitchen welcoming for both.',
  ac: 'Agree on an AC timer (24°C–25°C) at night and review the electricity meter reading together on the 1st.',
  study: 'Coordinate exam-week quiet hours in advance, with library/cafe study as a backup during group projects.',
  chores: 'Rotate recurring chores weekly in the Living Together tab or split a part-time helper if budgets allow.',
  pets: 'Decide upfront whether occasional pet visits are comfortable in common areas only.',
  privacy: 'Keep a clear “ask first” baseline for electronics and personal items while keeping basics shared.',
  social: 'Plan one optional monthly hangout while keeping weeknights low-pressure and independent.',
  wake: 'Use gentle vibration alarms and assign morning washroom slots around your earliest class.',
}

export function generateMatchInsight(userA, userB, compatibility) {
  if (!userA || !userB || !compatibility) {
    return null
  }

  const firstName = userB.name?.split(' ')[0] || 'this student'
  const matches = compatibility.matchingPreferences
  const conflicts = compatibility.potentialConflicts

  // Summary paragraph
  const topMatchLabels = matches.slice(0, 2).map((m) => m.category.toLowerCase())
  const primaryDiff = conflicts[0] || compatibility.differences[0]

  let summary = ''
  if (matches.length >= 2 && primaryDiff) {
    summary = `You and ${firstName} align naturally on ${topMatchLabels.join(' and ')}. However, your ${primaryDiff.category.toLowerCase()} preferences differ (${primaryDiff.labelA} vs ${primaryDiff.labelB}). Consider discussing expectations around ${primaryDiff.category.toLowerCase()} before committing to a shared lease.`
  } else if (matches.length >= 3) {
    summary = `Strong questionnaire balance! You and ${firstName} share agreement across ${matches.length} lifestyle areas including ${topMatchLabels.join(' and ')}. A quick chat about bills and move-in logistics is a great next step.`
  } else if (primaryDiff) {
    summary = `You bring complementary fire-and-water energy! While you differ on ${primaryDiff.category.toLowerCase()} (${primaryDiff.labelA} vs ${primaryDiff.labelB}), clear house rules can help bridge those habits.`
  } else {
    summary = `Complete a few more lifestyle questions to unlock richer compatibility insights with ${firstName}.`
  }

  const compromises = compatibility.differences.slice(0, 3).map((diff) => ({
    category: diff.category,
    tip: COMPROMISE_TEMPLATES[diff.id] || `Chat briefly about how you both approach ${diff.category.toLowerCase()}.`,
  }))

  const starters = []
  if (primaryDiff) {
    starters.push(
      `Hey ${firstName}! We seem aligned on most habits, though I'm "${primaryDiff.labelA}" and you're "${primaryDiff.labelB}" for ${primaryDiff.category.toLowerCase()}. How do you usually navigate that?`
    )
  }
  if (userB.interests?.length) {
    starters.push(
      `Hi ${firstName}! Saw you're into ${userB.interests[0]} — I'm hunting around ${userB.locality} too. Already shortlisted any places?`
    )
  }
  starters.push(
    `Hey ${firstName}, would you be open to splitting a quick tour of flats near ${userB.locality} this weekend?`
  )

  return {
    isSimulated: true,
    badgeLabel: 'Simulated AI Insight (Rule-based Demo)',
    headline:
      compatibility.percentage >= 80
        ? 'High lifestyle harmony'
        : compatibility.percentage >= 60
          ? 'Balanced match with minor compromises'
          : 'Complementary opposites — talk early',
    summary,
    compromises,
    starters: starters.slice(0, 3),
    conflictHighlights: conflicts.slice(0, 3),
  }
}
