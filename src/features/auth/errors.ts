import { isAuthError } from '@supabase/supabase-js';

export const NOT_CONFIGURED_MESSAGE =
  'Accounts are not available yet: this build has no Supabase project configured. ' +
  'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local and restart the app.';

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';
const NETWORK_MESSAGE = 'We could not reach the server. Check your connection and try again.';

/** Supabase Auth error codes mapped to messages a person can act on. */
const MESSAGES_BY_CODE: Record<string, string> = {
  invalid_credentials: 'Email or password is incorrect.',
  email_not_confirmed: 'Confirm your email first: open the link we sent you, then sign in.',
  user_already_exists: 'An account with this email already exists. Sign in instead.',
  email_exists: 'An account with this email already exists. Sign in instead.',
  weak_password: 'This password is too weak. Use at least 8 characters with upper and lower case letters and a number.',
  same_password: 'Choose a password different from your current one.',
  over_email_send_rate_limit: 'Too many emails were sent. Wait a few minutes and try again.',
  over_request_rate_limit: 'Too many attempts. Wait a few minutes and try again.',
  signup_disabled: 'New accounts are currently disabled.',
  email_address_invalid: 'This email address cannot be used. Try another one.',
  email_address_not_authorized: 'This email address cannot receive emails from this project yet.',
  otp_expired: 'This link has expired or was already used. Request a new one.',
  flow_state_expired: 'This link has expired. Request a new one.',
  flow_state_not_found:
    'This link must be opened on the device where you requested it. Request a new one from this device.',
  bad_code_verifier:
    'This link must be opened on the device where you requested it. Request a new one from this device.',
  session_expired: 'Your session has expired. Please sign in again.',
  session_not_found: 'Your session has expired. Please sign in again.',
  refresh_token_not_found: 'Your session has expired. Please sign in again.',
  reauthentication_needed: 'For your security, sign in again before changing your password.',
  user_banned: 'This account is suspended.',
};

/** Turns any thrown or returned error into one sentence for the UI. Never exposes raw internals. */
export function authErrorMessage(error: unknown): string {
  if (isAuthError(error)) {
    if (error.code && MESSAGES_BY_CODE[error.code]) return MESSAGES_BY_CODE[error.code] ?? GENERIC_MESSAGE;
    if (error.name === 'AuthRetryableFetchError' || error.status === 0) return NETWORK_MESSAGE;
    if (error.status === 429) return MESSAGES_BY_CODE.over_request_rate_limit ?? GENERIC_MESSAGE;
    if (/invalid login credentials/i.test(error.message)) return MESSAGES_BY_CODE.invalid_credentials ?? GENERIC_MESSAGE;
    return GENERIC_MESSAGE;
  }
  if (error instanceof TypeError && /network|fetch/i.test(error.message)) return NETWORK_MESSAGE;
  if (error instanceof Error && error.message === NOT_CONFIGURED_MESSAGE) return NOT_CONFIGURED_MESSAGE;
  return GENERIC_MESSAGE;
}

/** True when the server says the session itself is no longer valid (expired, revoked or user deleted). */
export function isSessionInvalidError(error: unknown): boolean {
  if (!isAuthError(error)) return false;
  if (error.name === 'AuthSessionMissingError') return true;
  if (error.code && ['session_not_found', 'session_expired', 'refresh_token_not_found', 'user_not_found', 'bad_jwt'].includes(error.code)) {
    return true;
  }
  return error.status === 401 || error.status === 403;
}
