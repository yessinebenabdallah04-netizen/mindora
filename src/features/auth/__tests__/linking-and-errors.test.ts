import { describe, expect, it } from '@jest/globals';
import { AuthApiError, AuthRetryableFetchError, AuthSessionMissingError } from '@supabase/supabase-js';

import { authErrorMessage, isSessionInvalidError } from '../errors';
import { parseCallbackParams } from '../linking';

describe('parseCallbackParams', () => {
  it('reads a PKCE code', () => {
    expect(parseCallbackParams({ code: 'abc' })).toEqual({ kind: 'code', code: 'abc' });
  });

  it('reads a token hash with a known type', () => {
    expect(parseCallbackParams({ token_hash: 'h', type: 'recovery' })).toEqual({
      kind: 'token_hash',
      tokenHash: 'h',
      type: 'recovery',
    });
    expect(parseCallbackParams({ token_hash: 'h', type: 'unknown' })).toEqual({ kind: 'empty' });
  });

  it('turns provider errors into a friendly message', () => {
    expect(
      parseCallbackParams({ error: 'access_denied', error_code: 'otp_expired', error_description: 'Email link is invalid or has expired' }),
    ).toEqual({ kind: 'error', message: 'This link has expired or was already used. Request a new one.' });
  });

  it('reports an empty link', () => {
    expect(parseCallbackParams({})).toEqual({ kind: 'empty' });
    expect(parseCallbackParams({ code: '' })).toEqual({ kind: 'empty' });
  });
});

describe('authErrorMessage', () => {
  it('maps known Supabase codes', () => {
    expect(authErrorMessage(new AuthApiError('Invalid login credentials', 400, 'invalid_credentials'))).toBe(
      'Email or password is incorrect.',
    );
    expect(authErrorMessage(new AuthApiError('Email not confirmed', 400, 'email_not_confirmed'))).toMatch(
      /Confirm your email/,
    );
    expect(authErrorMessage(new AuthApiError('exists', 422, 'user_already_exists'))).toMatch(/already exists/);
  });

  it('explains network failures', () => {
    expect(authErrorMessage(new AuthRetryableFetchError('Failed to fetch', 0))).toMatch(/could not reach the server/);
    expect(authErrorMessage(new TypeError('Network request failed'))).toMatch(/could not reach the server/);
  });

  it('never leaks unknown error details', () => {
    expect(authErrorMessage(new Error('relation "secret_table" does not exist'))).toBe(
      'Something went wrong. Please try again.',
    );
  });
});

describe('isSessionInvalidError', () => {
  it('detects expired, revoked or missing sessions', () => {
    expect(isSessionInvalidError(new AuthSessionMissingError())).toBe(true);
    expect(isSessionInvalidError(new AuthApiError('User not found', 403, 'user_not_found'))).toBe(true);
    expect(isSessionInvalidError(new AuthApiError('jwt expired', 401, 'bad_jwt'))).toBe(true);
  });

  it('ignores network errors so offline users stay signed in', () => {
    expect(isSessionInvalidError(new AuthRetryableFetchError('Failed to fetch', 0))).toBe(false);
    expect(isSessionInvalidError(new Error('boom'))).toBe(false);
  });
});
