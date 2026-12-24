// Shared rules and beginner-friendly messages for Supabase auth

export const SRM_EMAIL_DOMAIN = '@srmist.edu.in'
export const MIN_PASSWORD_LENGTH = 8

/**
 * Checks if an email ends with "@srmist.edu.in" and has a name before the "@".
 */
export function isSrmEmail(email) {
  const cleaned = (email || '').trim().toLowerCase()
  return /^[^\s@]+@srmist\.edu\.in$/.test(cleaned)
}

/**
 * Validates the Sign Up form before we call Supabase.
 * Returns a friendly error message string, or null when everything looks good.
 */
export function validateSignUpForm({ displayName, email, password }) {
  if ((displayName || '').trim().length < 2) {
    return 'Please enter your display name (at least 2 characters).'
  }
  if (!(email || '').trim()) {
    return 'Please enter your SRM email address.'
  }
  if (!isSrmEmail(email)) {
    return 'Please use your SRM college email ending in @srmist.edu.in.'
  }
  if ((password || '').length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
  }
  return null
}

/**
 * Validates the Login form before we call Supabase.
 * Returns a friendly error message string, or null when everything looks good.
 */
export function validateLoginForm({ email, password }) {
  if (!(email || '').trim()) {
    return 'Please enter your email address.'
  }
  if (!password) {
    return 'Please enter your password.'
  }
  return null
}

/**
 * Converts technical Supabase error messages into friendly text for students.
 */
export function getFriendlyAuthError(error) {
  const message = (error?.message || '').toLowerCase()

  if (message.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please try again.'
  }
  if (message.includes('email not confirmed')) {
    return 'Your email is not confirmed yet. Please check your inbox and click the confirmation link before logging in.'
  }
  if (message.includes('only srm email') || message.includes('srmist.edu.in')) {
    return 'Only SRM email addresses ending in @srmist.edu.in can sign up.'
  }
  if (message.includes('user already registered') || message.includes('already exists')) {
    return 'An account with this email already exists. Try logging in instead.'
  }
  if (message.includes('password should be at least')) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
  }
  if (message.includes('rate limit') || message.includes('too many requests')) {
    return 'Too many attempts right now. Please wait a moment and try again.'
  }
  if (
    error?.status === 504 ||
    error?.status === 502 ||
    error?.status === 503 ||
    message.includes('504') ||
    message.includes('gateway timeout') ||
    message.includes('timed out') ||
    message.includes('timeout')
  ) {
    return 'The sign-up server timed out (usually a slow confirmation email). Wait a moment and try again — if you already see a confirmation email, check your inbox/spam and try logging in.'
  }
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Could not reach the server. Please check your internet connection and try again.'
  }

  return error?.message || 'Something went wrong. Please try again.'
}
