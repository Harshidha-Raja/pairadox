/**
 * Rule-based Natural Language Smart Search Parser (Demo mode — no AI API required).
 * Example: "Find a quiet roommate near SRM under ₹7000."
 * Returns structured filter fields + human-readable editable chips.
 */

// Normalise Hindi and mixed-language searches before applying the shared rules.
const hindiTerms = [
  [/कट्टनकुलत्तूर|कट्टनकुलाथुर|एसआरएम/g, 'srm'],
  [/पोथेरी|पोतेरी/g, 'potheri'], [/गुडुवांचेरी|गुडुवंचेरी/g, 'guduvanchery'], [/उरापक्कम/g, 'urapakkam'],
  [/शांत|शान्त|शांति|सुकून/g, 'quiet'], [/चहल-पहल|संगीत/g, 'lively'],
  [/एकदम साफ़?|बहुत साफ़?/g, 'spotless'], [/साफ़?|सफ़ाई/g, 'tidy'],
  [/जल्दी सोना|जल्दी उठना/g, 'early bird'], [/देर रात/g, 'night owl'],
  [/मांसाहारी|नॉन[- ]?वेज/g, 'non-veg'], [/शाकाहारी|वेज/g, 'veg'], [/अंडे/g, 'eggs'],
  [/पढ़ाई/g, 'study'], [/निजी|अकेले|सिंगल/g, 'single'], [/दो लोगों|ट्विन/g, 'twin'],
  [/तीन लोगों|ट्रिपल/g, 'triple'], [/बिना एसी/g, 'non-ac'], [/एसी/g, 'ac'],
  [/वाई[- ]?फ़?ाई|इंटरनेट/g, 'wifi'], [/रसोई|किचन/g, 'kitchen'],
]

function searchableText(query) {
  let text = query.toLowerCase()
  if (!/[\u0900-\u097f]/.test(text)) return text
  text = text.normalize('NFC')
    .replace(/[०-९]/g, digit => digit.charCodeAt(0) - 0x966)
    .replace(/([\d,]+)\s*हज़?ार/g, '$1k')
    .replace(/([\d,]+k?)\s*(?:रुपये?|रुपए)?\s*(?:तक|से कम|के अंदर)/g, ' under $1 ')
  for (const [pattern, term] of hindiTerms) text = text.replace(pattern, ' ' + term + ' ')
  return text
}

export function parseSmartSearchQuery(rawQuery) {
  const query = (rawQuery || '').trim()
  const lower = searchableText(query)

  const filters = {}
  const chips = []

  if (!query) {
    return { filters, chips, recognizedCount: 0 }
  }

  // Budget extraction: "under ₹7000", "below 7k", "max 8500", "within 6,000"
  const budgetMatch = lower.match(/(?:under|below|max|within|less than|upto|up to|<=?)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)\s*(k)?/i)
  const standaloneRupee = lower.match(/(?:₹|rs\.?|inr)\s*([\d,]+)\s*(k)?/i)
  const matchedBudget = budgetMatch || standaloneRupee
  if (matchedBudget) {
    let val = Number(matchedBudget[1].replace(/,/g, ''))
    if (matchedBudget[2]?.toLowerCase() === 'k') val *= 1000
    if (val >= 2000 && val <= 30000) {
      filters.maxBudget = val
      chips.push({ key: 'maxBudget', label: `Budget ≤ ₹${val.toLocaleString('en-IN')}`, value: val })
    }
  }

  // Locality extraction (SRM maps to Kattankulathur)
  if (lower.includes('kattankulathur') || lower.includes('ktr') || lower.includes('srm')) {
    filters.locality = 'Kattankulathur'
    chips.push({ key: 'locality', label: 'Near Kattankulathur / SRM', value: 'Kattankulathur' })
  } else if (lower.includes('potheri')) {
    filters.locality = 'Potheri'
    chips.push({ key: 'locality', label: 'Locality: Potheri', value: 'Potheri' })
  } else if (lower.includes('guduvanchery') || lower.includes('guduvancheri')) {
    filters.locality = 'Guduvanchery'
    chips.push({ key: 'locality', label: 'Locality: Guduvanchery', value: 'Guduvanchery' })
  } else if (lower.includes('urapakkam')) {
    filters.locality = 'Urapakkam'
    chips.push({ key: 'locality', label: 'Locality: Urapakkam', value: 'Urapakkam' })
  }

  // Noise / Quiet
  if (/\b(quiet|silent|peaceful|calm|no noise|introvert)\b/.test(lower)) {
    filters.noise = 'quiet'
    chips.push({ key: 'noise', label: 'Quiet environment', value: 'quiet' })
  } else if (/\b(lively|social|music|fun|party)\b/.test(lower)) {
    filters.noise = 'lively'
    chips.push({ key: 'noise', label: 'Lively energy', value: 'lively' })
  }

  // Cleanliness
  if (/\b(spotless|super clean|very clean)\b/.test(lower)) {
    filters.cleanliness = 'spotless'
    chips.push({ key: 'cleanliness', label: 'Spotless rooms', value: 'spotless' })
  } else if (/\b(clean|tidy|neat|organized|organised)\b/.test(lower)) {
    filters.cleanliness = 'tidy'
    chips.push({ key: 'cleanliness', label: 'Clean & tidy', value: 'tidy' })
  }

  // Sleep schedule
  if (/\b(early bird|early riser|early sleep|morning person)\b/.test(lower)) {
    filters.sleep = 'early-bird'
    chips.push({ key: 'sleep', label: 'Early bird', value: 'early-bird' })
  } else if (/\b(night owl|late night|late coder|stays up)\b/.test(lower)) {
    filters.sleep = 'night-owl'
    chips.push({ key: 'sleep', label: 'Night owl', value: 'night-owl' })
  }

  // Food preference
  if (/\b(pure veg|vegetarian|veg only|veg)\b/.test(lower) && !lower.includes('non-veg') && !lower.includes('non veg')) {
    filters.food = 'veg'
    chips.push({ key: 'food', label: 'Pure Veg', value: 'veg' })
  } else if (/\b(non-veg|non veg|nonveg)\b/.test(lower)) {
    filters.food = 'non-veg'
    chips.push({ key: 'food', label: 'Non-Veg Friendly', value: 'non-veg' })
  } else if (/\b(eggetarian|eggs)\b/.test(lower)) {
    filters.food = 'eggetarian'
    chips.push({ key: 'food', label: 'Eggetarian', value: 'eggetarian' })
  }

  // Study habits
  if (/\b(study|studious|silent study|exam)\b/.test(lower)) {
    filters.study = 'silent-room'
    chips.push({ key: 'study', label: 'Silent study habit', value: 'silent-room' })
  }

  // Room type
  if (/\b(single|private|studio)\b/.test(lower)) {
    filters.roomType = 'Single Private'
    chips.push({ key: 'roomType', label: 'Single Private', value: 'Single Private' })
  } else if (/\b(twin|double|2 sharing|two sharing)\b/.test(lower)) {
    filters.roomType = 'Twin Sharing'
    chips.push({ key: 'roomType', label: 'Twin Sharing', value: 'Twin Sharing' })
  } else if (/\b(triple|3 sharing|three sharing)\b/.test(lower)) {
    filters.roomType = 'Triple Sharing'
    chips.push({ key: 'roomType', label: 'Triple Sharing', value: 'Triple Sharing' })
  } else if (/\b(2bhk|flat)\b/.test(lower)) {
    filters.roomType = '2BHK Shared Flat'
    chips.push({ key: 'roomType', label: '2BHK Shared Flat', value: '2BHK Shared Flat' })
  }

  // Room amenity hints (for Rooms smart search)
  if (/\b(ac|air conditioned|air-conditioned)\b/.test(lower) && !lower.includes('non-ac') && !lower.includes('non ac')) {
    filters.acOnly = true
    chips.push({ key: 'acOnly', label: 'AC available', value: true })
  }
  if (/\b(wifi|wi-fi|internet|fiber)\b/.test(lower)) {
    filters.wifiOnly = true
    chips.push({ key: 'wifiOnly', label: 'Wi-Fi included', value: true })
  }
  if (/\b(kitchen|cook|cooking)\b/.test(lower)) {
    filters.kitchenOnly = true
    chips.push({ key: 'kitchenOnly', label: 'Kitchen access', value: true })
  }

  return {
    filters,
    chips,
    recognizedCount: chips.length,
  }
}
