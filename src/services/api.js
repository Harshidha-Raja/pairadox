/**
 * Backend Integration Adapter Layer.
 *
 * Keeps future API wiring cleanly separated from React UI components.
 * Currently all endpoints run in Demo Mode (localStorage + mock data) because
 * this repository contains only the frontend Vite starter template.
 *
 * Set `VITE_API_BASE_URL` in `.env` when connecting a live backend.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || null

export const INTEGRATION_STATUS = {
  isLiveBackendConnected: Boolean(API_BASE_URL),
  mode: API_BASE_URL ? 'live-api' : 'demo-localstorage',
  capabilities: [
    { feature: 'Authentication & College Email Verification', source: API_BASE_URL ? 'REST API' : 'Demo (localStorage · unverified badge)' },
    { feature: 'Profiles & 15-Step Lifestyle Quiz', source: 'Demo (localStorage)' },
    { feature: '5-Core Compatibility Engine (20 pts each)', source: 'Client-side deterministic engine' },
    { feature: 'Room & PG Listings / Vacancy Tracking', source: 'Demo (localStorage)' },
    { feature: 'Natural Language Smart Search', source: 'Client-side rule-based parser' },
    { feature: 'AI-Style Match Insights & Starters', source: 'Simulated deterministic templates' },
    { feature: 'Match Requests, Chat & Simulated Replies', source: 'Demo (localStorage)' },
    { feature: 'Living Together Tools & Moderation Queue', source: 'Demo (localStorage)' },
  ],
}

export async function apiFetch(endpoint, options = {}) {
  if (!API_BASE_URL) {
    return { ok: false, offlineDemo: true, data: null }
  }
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })
  if (!response.ok) {
    throw new Error(`API error (${response.status})`)
  }
  return { ok: true, offlineDemo: false, data: await response.json() }
}

export function simulateReplyText(recipientProfile, userText) {
  const name = recipientProfile?.name?.split(' ')[0] || 'Hey'
  const lower = (userText || '').toLowerCase()
  if (lower.includes('rent') || lower.includes('budget') || lower.includes('deposit')) {
    return `Good question! My target is around ₹${(recipientProfile?.budgetMax || 7500).toLocaleString('en-IN')}/mo including basics. Splitting deposit evenly works for me.`
  }
  if (lower.includes('visit') || lower.includes('tour') || lower.includes('weekend')) {
    return `This weekend works great! Should we meet near ${recipientProfile?.locality || 'SRM gate'} around 11 AM and check two places back-to-back?`
  }
  if (lower.includes('guest') || lower.includes('friend')) {
    return `A quick heads-up message beforehand is totally fine with me — especially keeping exam weeks calm. Appreciate you asking upfront!`
  }
  if (lower.includes('clean') || lower.includes('chore') || lower.includes('kitchen')) {
    return `Let's set up the weekly chore wheel in the Living Together tab once we finalize a flat — super easy to stay fair that way.`
  }
  if (lower.includes('ac') || lower.includes('eb') || lower.includes('electricity')) {
    return `We can track the meter on the 1st of every month and run the timer around 24°C–25°C at night to keep EB reasonable.`
  }
  return `Love how aligned we are! Want to check our shared checklist or shortlist a place in ${recipientProfile?.locality || 'Kattankulathur'}? — ${name}`
}
