// Maps quiz questionId + optionValue to the matching sticker image in /public/stickers/.
// Matches the exact artwork order in QuizPage.jsx.
export const STICKER_ART = {
  sleep: { 'early-bird': 'sunrise', balanced: 'balance', 'night-owl': 'owl' },
  cleanliness: { spotless: 'diamond', tidy: 'broom', relaxed: 'chair' },
  noise: { quiet: 'headphones', moderate: 'radio', lively: 'boombox' },
  wake: { 'early-riser': 'alarm', 'mid-morning': 'latte', 'late-riser': 'cat' },
  study: { 'silent-room': 'desk', 'library-cafe': 'library', 'group-music': 'books' },
  food: { veg: 'salad', eggetarian: 'egg', 'non-veg': 'curry' },
  guests: { rarely: 'door', occasional: 'wave', frequent: 'party' },
  social: { independent: 'cactus', friendly: 'friends', besties: 'popcorn' },
  privacy: { high: 'lock', balanced: 'scale', open: 'heart' },
  pets: { 'no-pets': 'petfree', 'visits-ok': 'paws', 'pet-lover': 'pets' },
  ac: { 'fan-only': 'fan', 'night-ac': 'night', 'always-cool': 'ice' },
  groceries: { separate: 'lunch', 'basics-only': 'staples', shared: 'cart' },
  chores: { scheduled: 'calendar', 'as-needed': 'sponge', maid: 'bucket' },
  smokeFree: { home: 'smokefree', balcony: 'breeze', discuss: 'chat' },
  alcoholFree: { home: 'alcoholfree', events: 'water', discuss: 'handshake' },
}

export function getStickerArt(questionId, optionValue) {
  return STICKER_ART[questionId]?.[optionValue] || null
}

// Deterministic tilt between -3deg and 3deg so stickers never jitter on re-render.
export function getStickerTilt(seed) {
  const str = String(seed || '')
  let hash = 0
  for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) | 0
  const steps = [-3, -1.5, 1, 2.5, -2, 1.5, 3, -1]
  return `${steps[Math.abs(hash) % steps.length]}deg`
}
