import * as Linking from 'expo-linking';

/**
 * Where Supabase sends people back after they click a link in an auth email
 * (sign-up confirmation, password recovery, email change). It resolves to
 * `mindora://auth/callback` in builds, `exp://<host>/--/auth/callback` in Expo Go and
 * `<origin>/auth/callback` on web. Each must be in Supabase's Redirect URLs allow list.
 */
export function authRedirectUrl(): string {
  return Linking.createURL('/auth/callback');
}

export type CallbackParams =
  | { kind: 'code'; code: string }
  | { kind: 'token_hash'; tokenHash: string; type: EmailOtpType }
  | { kind: 'error'; message: string }
  | { kind: 'empty' };

export type EmailOtpType = 'signup' | 'invite' | 'magiclink' | 'recovery' | 'email_change' | 'email';

const OTP_TYPES: readonly EmailOtpType[] = ['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'email'];

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  const single = Array.isArray(value) ? value[0] : value;
  return single === undefined || single === '' ? undefined : single;
}

/**
 * Reads the parameters Supabase appends to the callback URL.
 * - `code`: PKCE flow (default for this app).
 * - `token_hash` + `type`: when the email template links with `{{ .TokenHash }}` (works across devices).
 * - `error_description`: the link was rejected (expired, already used...).
 */
export function parseCallbackParams(params: RawParams): CallbackParams {
  const errorDescription = first(params.error_description) ?? first(params.error);
  if (errorDescription) {
    const code = first(params.error_code);
    const expired = code === 'otp_expired' || /expired|invalid/i.test(errorDescription);
    return {
      kind: 'error',
      message: expired
        ? 'This link has expired or was already used. Request a new one.'
        : 'This link could not be used. Request a new one.',
    };
  }

  const code = first(params.code);
  if (code) return { kind: 'code', code };

  const tokenHash = first(params.token_hash);
  const type = first(params.type);
  if (tokenHash && type && (OTP_TYPES as readonly string[]).includes(type)) {
    return { kind: 'token_hash', tokenHash, type: type as EmailOtpType };
  }

  return { kind: 'empty' };
}
