/**
 * In-memory stand-in for the Supabase client, used by the auth flow tests. It mimics the parts
 * of supabase-js the app calls (auth events, error codes, PKCE links) and enforces the same
 * "own row only" rule as the RLS policies on public.profiles.
 */
import { AuthApiError, AuthSessionMissingError, type Session, type User } from '@supabase/supabase-js';

type AuthEvent = 'INITIAL_SESSION' | 'SIGNED_IN' | 'SIGNED_OUT' | 'PASSWORD_RECOVERY' | 'USER_UPDATED';
type Listener = (event: AuthEvent, session: Session | null) => void;

type FakeAccount = {
  id: string;
  email: string;
  password: string;
  confirmed: boolean;
  metadata: Record<string, string>;
};

type ProfileRecord = { id: string; first_name: string; last_name: string; created_at: string; updated_at: string };

export type FakeSupabaseOptions = {
  requireEmailConfirmation?: boolean;
};

let counter = 0;
const nextId = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`;

export function createFakeSupabase({ requireEmailConfirmation = false }: FakeSupabaseOptions = {}) {
  const accounts = new Map<string, FakeAccount>();
  const profiles = new Map<string, ProfileRecord>();
  const links = new Map<string, { email: string; type: 'recovery' | 'signup' }>();
  const listeners = new Set<Listener>();
  let session: Session | null = null;
  let getUserError: Error | null = null;

  const calls = {
    resetPasswordForEmail: [] as { email: string; redirectTo?: string }[],
    signUp: [] as { email: string; data: unknown; emailRedirectTo?: string }[],
    signOut: [] as { scope?: string }[],
    updateUser: [] as Record<string, unknown>[],
  };

  const emit = (event: AuthEvent, value: Session | null) => listeners.forEach((listener) => listener(event, value));

  const toUser = (account: FakeAccount): User =>
    ({
      id: account.id,
      email: account.email,
      aud: 'authenticated',
      app_metadata: {},
      user_metadata: account.metadata,
      created_at: new Date(0).toISOString(),
    }) as User;

  const makeSession = (account: FakeAccount): Session => ({
    access_token: `access-${account.id}-${Date.now()}`,
    refresh_token: `refresh-${account.id}`,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: toUser(account),
  });

  const currentAccount = () => (session ? [...accounts.values()].find((a) => a.id === session?.user.id) : undefined);

  const createProfile = (account: FakeAccount) => {
    const now = new Date().toISOString();
    profiles.set(account.id, {
      id: account.id,
      first_name: account.metadata.first_name ?? 'MINDORA',
      last_name: account.metadata.last_name ?? 'User',
      created_at: now,
      updated_at: now,
    });
  };

  const auth = {
    onAuthStateChange(listener: Listener) {
      listeners.add(listener);
      // supabase-js reports the restored session asynchronously after loading storage.
      setTimeout(() => listener('INITIAL_SESSION', session), 0);
      return { data: { subscription: { unsubscribe: () => listeners.delete(listener) } } };
    },
    async getUser() {
      if (getUserError) return { data: { user: null }, error: getUserError };
      const account = currentAccount();
      if (!account) return { data: { user: null }, error: new AuthSessionMissingError() };
      return { data: { user: toUser(account) }, error: null };
    },
    async signInWithPassword({ email, password }: { email: string; password: string }) {
      const account = accounts.get(email);
      if (!account || account.password !== password) {
        return {
          data: { user: null, session: null },
          error: new AuthApiError('Invalid login credentials', 400, 'invalid_credentials'),
        };
      }
      if (!account.confirmed) {
        return { data: { user: null, session: null }, error: new AuthApiError('Email not confirmed', 400, 'email_not_confirmed') };
      }
      session = makeSession(account);
      emit('SIGNED_IN', session);
      return { data: { user: session.user, session }, error: null };
    },
    async signUp({
      email,
      password,
      options,
    }: {
      email: string;
      password: string;
      options?: { data?: Record<string, string>; emailRedirectTo?: string };
    }) {
      calls.signUp.push({ email, data: options?.data, emailRedirectTo: options?.emailRedirectTo });
      if (accounts.has(email)) {
        // Supabase hides whether the email exists when confirmation is on.
        return { data: { user: null, session: null }, error: requireEmailConfirmation ? null : new AuthApiError('User already registered', 422, 'user_already_exists') };
      }
      const account: FakeAccount = { id: nextId(), email, password, confirmed: !requireEmailConfirmation, metadata: options?.data ?? {} };
      accounts.set(email, account);
      createProfile(account); // what the handle_new_user trigger does
      if (requireEmailConfirmation) {
        links.set(`signup-${account.id}`, { email, type: 'signup' });
        return { data: { user: toUser(account), session: null }, error: null };
      }
      session = makeSession(account);
      emit('SIGNED_IN', session);
      return { data: { user: session.user, session }, error: null };
    },
    async signOut(options?: { scope?: string }) {
      calls.signOut.push(options ?? {});
      session = null;
      emit('SIGNED_OUT', null);
      return { error: null };
    },
    async resetPasswordForEmail(email: string, options?: { redirectTo?: string }) {
      calls.resetPasswordForEmail.push({ email, redirectTo: options?.redirectTo });
      if (accounts.has(email)) links.set(`recovery-${email}`, { email, type: 'recovery' });
      return { data: {}, error: null };
    },
    async exchangeCodeForSession(code: string) {
      const link = links.get(code);
      const account = link ? accounts.get(link.email) : undefined;
      if (!link || !account) {
        return { data: { user: null, session: null }, error: new AuthApiError('invalid flow state', 404, 'flow_state_not_found') };
      }
      links.delete(code); // single use
      account.confirmed = true;
      session = makeSession(account);
      emit(link.type === 'recovery' ? 'PASSWORD_RECOVERY' : 'SIGNED_IN', session);
      return { data: { user: session.user, session }, error: null };
    },
    async verifyOtp() {
      return { data: { user: null, session: null }, error: new AuthApiError('Token has expired or is invalid', 403, 'otp_expired') };
    },
    async updateUser(attributes: { password?: string; email?: string }) {
      calls.updateUser.push(attributes);
      const account = currentAccount();
      if (!account || !session) return { data: { user: null }, error: new AuthSessionMissingError() };
      if (attributes.password) {
        if (attributes.password === account.password) {
          return { data: { user: null }, error: new AuthApiError('same password', 422, 'same_password') };
        }
        account.password = attributes.password;
      }
      emit('USER_UPDATED', session);
      return { data: { user: toUser(account) }, error: null };
    },
    async startAutoRefresh() {},
    async stopAutoRefresh() {},
  };

  /** Minimal PostgREST builder for `profiles`, applying the RLS rule id = auth.uid(). */
  function from(table: string) {
    if (table !== 'profiles') throw new Error(`Unexpected table ${table}`);
    let op: 'select' | 'update' | 'insert' = 'select';
    let fields: Partial<ProfileRecord> = {};
    let filterId: string | null = null;

    const run = (): { data: ProfileRecord | null; error: Error | null } => {
      const uid = session?.user.id;
      if (!uid) return { data: null, error: null }; // anon sees nothing
      if (op === 'insert') {
        if (fields.id !== uid) return { data: null, error: new Error('new row violates row-level security policy') };
        const now = new Date().toISOString();
        const row = { ...(fields as ProfileRecord), created_at: now, updated_at: now };
        profiles.set(uid, row);
        return { data: row, error: null };
      }
      const row = filterId === uid ? profiles.get(uid) ?? null : null;
      if (op === 'update' && row) {
        Object.assign(row, fields, { updated_at: new Date().toISOString() });
      }
      return { data: row ? { ...row } : null, error: null };
    };

    const builder = {
      select: () => builder,
      eq: (_column: 'id', value: string) => {
        filterId = value;
        return builder;
      },
      update: (values: Partial<ProfileRecord>) => {
        op = 'update';
        fields = values;
        return builder;
      },
      insert: (values: Partial<ProfileRecord>) => {
        op = 'insert';
        fields = values;
        return builder;
      },
      maybeSingle: async () => run(),
      single: async () => {
        const result = run();
        return result.data || result.error ? result : { data: null, error: new Error('no rows') };
      },
    };
    return builder;
  }

  return {
    client: { auth, from },
    calls,
    accounts,
    profiles,
    /** Adds a confirmed account, as if registered earlier. */
    seedAccount(email: string, password: string, names = { first_name: 'Amira', last_name: 'Ben Salah' }) {
      const account: FakeAccount = { id: nextId(), email, password, confirmed: true, metadata: names };
      accounts.set(email, account);
      createProfile(account);
      return account;
    },
    /** Simulates a session restored from secure storage when the app reopens. */
    restoreSession(email: string) {
      const account = accounts.get(email);
      if (!account) throw new Error('unknown account');
      session = makeSession(account);
    },
    /** Makes the server reject the stored session (expired / revoked). */
    rejectSession() {
      getUserError = new AuthApiError('Session not found', 403, 'session_not_found');
    },
    get session() {
      return session;
    },
  };
}

export type FakeSupabase = ReturnType<typeof createFakeSupabase>;
