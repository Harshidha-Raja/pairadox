const STORAGE_KEY = 'roomsync_demo_state_v1'
const THEME_KEY = 'roomsync_theme_v1'

export function loadPersistedState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function savePersistedState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Quota exceeded or private browsing — fail silently
  }
}

export function clearPersistedState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage access errors
  }
}

export function loadThemePreference() {
  try {
    const saved = window.localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark'
    }
    return 'light'
  } catch {
    return 'light'
  }
}

export function saveThemePreference(theme) {
  try {
    window.localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Ignore
  }
}
