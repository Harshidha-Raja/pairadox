export const IMPORTANCE_LEVELS = [
  { id: 'flexible', label: 'Flexible', description: 'Nice to match, no score penalty if different', color: 'aqua' },
  { id: 'important', label: 'Important', description: 'Strongly preferred — small score drop if different', color: 'ocean' },
  { id: 'must-have', label: 'Must-have (non-negotiable)', description: 'Strongly drops score — 0% if opposite! Use sparingly.', color: 'sunset' },
]

export const CORE_CATEGORY_IDS = ['sleep', 'noise', 'cleanliness', 'guests', 'groceries']

export const QUIZ_QUESTIONS = [
  {
    id: 'sleep',
    isCore: true,
    category: 'Sleeping schedule',
    prompt: 'When do you usually wind down and go to sleep?',
    helper: 'Core match category · 20 pts',
    element: 'fire-water',
    options: [
      { value: 'early-bird', label: 'Early Bird', sub: 'Asleep by 10:30 PM', vibe: 'water', emoji: '🌅' },
      { value: 'balanced', label: 'Balanced', sub: '11:00 PM – 12:30 AM', vibe: 'blend', emoji: '🌙' },
      { value: 'night-owl', label: 'Night Owl', sub: '1:00 AM or later', vibe: 'fire', emoji: '🦉' },
    ],
  },
  {
    id: 'wake',
    isCore: false,
    category: 'Waking schedule',
    prompt: 'What does your morning alarm routine look like?',
    helper: 'Helps align bathroom & kitchen mornings',
    element: 'water',
    options: [
      { value: 'early-riser', label: 'Before 7 AM', sub: 'One alarm, straight up', vibe: 'water', emoji: '☀️' },
      { value: 'mid-morning', label: '7 AM – 9 AM', sub: 'Ready for 8/9 AM lectures', vibe: 'blend', emoji: '☕' },
      { value: 'late-riser', label: 'After 9 AM', sub: 'Slow mornings & snooze', vibe: 'fire', emoji: '🛏️' },
    ],
  },
  {
    id: 'cleanliness',
    isCore: true,
    category: 'Cleanliness',
    prompt: 'How tidy do you like shared spaces to stay?',
    helper: 'Core match category · 20 pts',
    element: 'water',
    options: [
      { value: 'spotless', label: 'Spotless', sub: 'Everything in its place daily', vibe: 'water', emoji: '✨' },
      { value: 'tidy', label: 'Mostly Tidy', sub: 'Quick daily reset, weekly deep clean', vibe: 'blend', emoji: '🧹' },
      { value: 'relaxed', label: 'Relaxed', sub: 'Lived-in vibe, clean on weekends', vibe: 'fire', emoji: '🛋️' },
    ],
  },
  {
    id: 'study',
    isCore: false,
    category: 'Study habits',
    prompt: 'Where and how do you get your best studying done?',
    helper: 'Prevents exam-week friction',
    element: 'blend',
    options: [
      { value: 'silent-room', label: 'Quiet in Room', sub: 'Desk lamp & total silence', vibe: 'water', emoji: '📚' },
      { value: 'library-cafe', label: 'Library / Labs', sub: 'Room is mostly to unwind', vibe: 'blend', emoji: '🏛️' },
      { value: 'group-music', label: 'Music & Collab', sub: 'Soft playlists or study groups', vibe: 'fire', emoji: '🎧' },
    ],
  },
  {
    id: 'noise',
    isCore: true,
    category: 'Noise tolerance',
    prompt: 'How much sound feels comfortable inside the room?',
    helper: 'Core match category · 20 pts',
    element: 'fire-water',
    options: [
      { value: 'quiet', label: 'Quiet Sanctuary', sub: 'Headphones preferred anytime', vibe: 'water', emoji: '🤫' },
      { value: 'moderate', label: 'Moderate Buzz', sub: 'Calls & low videos are okay', vibe: 'blend', emoji: '🎵' },
      { value: 'lively', label: 'Lively Energy', sub: 'Speakers, gaming & chatter welcome', vibe: 'fire', emoji: '🔊' },
    ],
  },
  {
    id: 'food',
    isCore: false,
    category: 'Food preferences',
    prompt: 'What is your kitchen and food comfort level?',
    helper: 'Important for cooking & fridge sharing',
    element: 'fire',
    options: [
      { value: 'veg', label: 'Pure Veg', sub: 'Prefer vegetarian kitchen only', vibe: 'water', emoji: '🥗' },
      { value: 'eggetarian', label: 'Eggetarian / Flex', sub: 'Eggs ok, outside non-veg fine', vibe: 'blend', emoji: '🍳' },
      { value: 'non-veg', label: 'Non-Veg Friendly', sub: 'Open to all cooking & meals', vibe: 'fire', emoji: '🍛' },
    ],
  },
  {
    id: 'guests',
    isCore: true,
    category: 'Guest frequency',
    prompt: 'How often are you comfortable having friends over?',
    helper: 'Core match category · 20 pts',
    element: 'fire',
    options: [
      { value: 'rarely', label: 'Rarely / Never', sub: 'Keep our room private', vibe: 'water', emoji: '🚪' },
      { value: 'occasional', label: 'Occasionally', sub: 'With a quick heads-up', vibe: 'blend', emoji: '👋' },
      { value: 'frequent', label: 'Anytime', sub: 'Love hosting hangouts', vibe: 'fire', emoji: '🎉' },
    ],
  },
  {
    id: 'social',
    isCore: false,
    category: 'Social preferences',
    prompt: 'What kind of roommate bond are you hoping for?',
    helper: 'Sets expectations from day one',
    element: 'fire-water',
    options: [
      { value: 'independent', label: 'Respectful Space', sub: 'Friendly waves, separate lives', vibe: 'water', emoji: '🧘' },
      { value: 'friendly', label: 'Chill Friends', sub: 'Occasional dinners & chats', vibe: 'blend', emoji: '🤝' },
      { value: 'besties', label: 'Hangout Crew', sub: 'Weekend trips & movie nights', vibe: 'fire', emoji: '🔥' },
    ],
  },
  {
    id: 'privacy',
    isCore: false,
    category: 'Privacy',
    prompt: 'How do you feel about personal space and sharing items?',
    helper: 'Avoids awkward borrowing moments',
    element: 'water',
    options: [
      { value: 'high', label: 'Ask Every Time', sub: 'Clear boundaries on belongings', vibe: 'water', emoji: '🔒' },
      { value: 'balanced', label: 'Shared Basics', sub: 'Common items ok, personal separate', vibe: 'blend', emoji: '⚖️' },
      { value: 'open', label: 'Mi Casa Es Su Casa', sub: 'Easygoing about casual sharing', vibe: 'fire', emoji: '🫶' },
    ],
  },
  {
    id: 'pets',
    isCore: false,
    category: 'Pets',
    prompt: 'Where do you stand on pets inside a flat or PG?',
    helper: 'For pet-friendly shared flats',
    element: 'blend',
    options: [
      { value: 'no-pets', label: 'No Pets', sub: 'Allergies or prefer pet-free', vibe: 'water', emoji: '🚫' },
      { value: 'visits-ok', label: 'Visits Fine', sub: 'Okay visiting, not full-time', vibe: 'blend', emoji: '🐾' },
      { value: 'pet-lover', label: 'Pet Friendly', sub: 'Would love a cat or dog around', vibe: 'fire', emoji: '🐶' },
    ],
  },
  {
    id: 'ac',
    isCore: false,
    category: 'AC preferences',
    prompt: 'What is your ideal room climate in Chennai heat?',
    helper: 'Directly affects the EB bill split',
    element: 'water',
    options: [
      { value: 'fan-only', label: 'Fan / Natural Air', sub: 'Saves electricity bills', vibe: 'fire', emoji: '🌬️' },
      { value: 'night-ac', label: 'AC at Night', sub: 'Timer set to 24°C–25°C', vibe: 'blend', emoji: '🌙' },
      { value: 'always-cool', label: 'Chilly AC', sub: '20°C–22°C whenever home', vibe: 'water', emoji: '❄️' },
    ],
  },
  {
    id: 'groceries',
    isCore: true,
    category: 'Shared groceries',
    prompt: 'How should we handle groceries and kitchen essentials?',
    helper: 'Core match category · 20 pts',
    element: 'fire-water',
    options: [
      { value: 'separate', label: 'Fully Separate', sub: 'Own shelf, own bills', vibe: 'water', emoji: '🧺' },
      { value: 'basics-only', label: 'Share Basics', sub: 'Water, milk & spices together', vibe: 'blend', emoji: '🥛' },
      { value: 'shared', label: 'Split Together', sub: 'Common basket & monthly split', vibe: 'fire', emoji: '🛒' },
    ],
  },
  {
    id: 'chores',
    isCore: false,
    category: 'Household responsibilities',
    prompt: 'How do you prefer to handle chores and upkeep?',
    helper: 'Feeds directly into Living Together',
    element: 'blend',
    options: [
      { value: 'scheduled', label: 'Weekly Roster', sub: 'Fixed days & rotation chart', vibe: 'water', emoji: '📅' },
      { value: 'as-needed', label: 'Pitch In Naturally', sub: 'Whoever notices, handles it', vibe: 'blend', emoji: '🙌' },
      { value: 'maid', label: 'Hire Help / Split', sub: 'Pool budget for maid or cook', vibe: 'fire', emoji: '🧑‍🍳' },
    ],
  },
  {
    id: 'smokeFree',
    isCore: false,
    category: 'Cigarette smoke',
    prompt: 'How do you feel about smoking at home?',
    helper: 'Ranges from strict to completely open',
    element: 'water',
    options: [
      { value: 'home', label: 'Not allowed', sub: 'No smoking indoors or on balcony', vibe: 'water', emoji: '🚭' },
      { value: 'discuss', label: 'Let’s talk', sub: 'Open to agreeing on house rules', vibe: 'blend', emoji: '💬' },
      { value: 'balcony', label: 'It’s OK', sub: 'Smoking is completely fine with me', vibe: 'fire', emoji: '🍃' },
    ],
  },
  {
    id: 'alcoholFree',
    isCore: false,
    category: 'Alcohol at home',
    prompt: 'How do you feel about alcohol at home?',
    helper: 'Ranges from strict to completely open',
    element: 'water',
    options: [
      { value: 'home', label: 'Not allowed', sub: 'Keep our home alcohol-free', vibe: 'water', emoji: '🏠' },
      { value: 'discuss', label: 'Let’s talk', sub: 'Open to agreeing on house rules', vibe: 'blend', emoji: '🤝' },
      { value: 'events', label: 'It’s OK', sub: 'Drinking is completely fine with me', vibe: 'fire', emoji: '🍻' },
    ],
  },
]

export const QUIZ_MAP = Object.fromEntries(QUIZ_QUESTIONS.map((q) => [q.id, q]))

export function getOptionLabel(questionId, value) {
  const q = QUIZ_MAP[questionId]
  if (!q) return value || 'Not set'
  const opt = q.options.find((o) => o.value === value)
  return opt ? opt.label : value || 'Not set'
}

export function getOptionEmoji(questionId, value) {
  const q = QUIZ_MAP[questionId]
  if (!q) return '•'
  const opt = q.options.find((o) => o.value === value)
  return opt ? opt.emoji : '•'
}

export const LOCALITIES = [
  'Kattankulathur',
  'Potheri',
  'Guduvanchery',
  'Urapakkam',
]

export const ROOM_TYPES = [
  'Single Private',
  'Twin Sharing',
  'Triple Sharing',
  '2BHK Shared Flat',
  '3BHK Shared Flat',
]

export const INTEREST_OPTIONS = [
  'Coding & Hackathons',
  'Badminton',
  'Music & Guitar',
  'Photography',
  'Filter Coffee',
  'Gym & Fitness',
  'Anime & Movies',
  'Reading',
  'Cooking',
  'Gaming',
  'Robotics',
  'Sketching',
  'Cricket',
  'Yoga',
  'Cycling',
  'Board Games',
]

export const COLLEGES = [
  'SRM IST Kattankulathur',
  'SRM Medical College',
  'VIT Chennai (Nearby)',
  'B.S. Abdur Rahman Crescent',
  'Tagore Engineering College',
]
