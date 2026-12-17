import type { Session, User } from '@supabase/supabase-js';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import { isSupabaseConfigured } from '@/config/env';
import { fetchProfile, saveProfileNames, type Profile } from '@/features/profile/profileApi';
import { getSupabase } from '@/lib/supabase';
import { secureStorage } from '@/lib/secureStorage';

import { authErrorMessage, isSessionInvalidError, NOT_CONFIGURED_MESSAGE } from './errors';
import { authRedirectUrl, type CallbackParams } from './linking';
import { normalizeEmail, normalizeName } from './validation';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

/** Every action resolves (never throws) with either `error: null` or a message for the UI. */
export type ActionResult<Extra = object> = ({ error: null } & Extra) | { error: string };

export const SESSION_EXPIRED_NOTICE = 'Your session has expired. Please sign in again.';
const ONBOARDING_KEY = 'mindora.onboarding-complete';

type AuthContextValue = {
  isConfigured: boolean;
  status: AuthStatus;
  session: Session | null;
  user: User | null;
  /** True while the user arrived from a password-recovery link and must choose a new password. */
  isRecovery: boolean;
  onboardingComplete: boolean;
  /** One-off message for the sign-in screen, e.g. after a session expired. */
  notice: string | null;
  clearNotice: () => void;

  profile: Profile | null;
  profileError: string | null;
  reloadProfile: () => Promise<void>;

  completeOnboarding: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<ActionResult>;
  signUp: (input: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => Promise<ActionResult<{ needsEmailConfirmation: boolean }>>;
  requestPasswordReset: (email: string) => Promise<ActionResult>;
  completeEmailLink: (params: CallbackParams) => Promise<ActionResult<{ recovery: boolean }>>;
  finishPasswordRecovery: (newPassword: string) => Promise<ActionResult>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<ActionResult>;
  updateProfile: (input: {
    firstName: string;
    lastName: string;
    email: string;
  }) => Promise<ActionResult<{ emailChangePending: boolean }>>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>.');
  return value;
}

const notConfigured = { error: NOT_CONFIGURED_MESSAGE } as const;

export function AuthProvider({ children }: PropsWithChildren) {
  // Without a configured Supabase project nobody can sign in, so there is nothing to restore.
  const [status, setStatus] = useState<AuthStatus>(() => (isSupabaseConfigured ? 'loading' : 'signedOut'));
  const [session, setSession] = useState<Session | null>(null);
  const [isRecovery, setIsRecovery] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [onboardingLoaded, setOnboardingLoaded] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Set while the user signs out on purpose, so that SIGNED_OUT is not reported as an expiry.
  const signingOut = useRef(false);
  const hadSession = useRef(false);
  // Set synchronously by the PASSWORD_RECOVERY event, read right after a link is verified.
  const recoveryEvent = useRef(false);

  // Onboarding flag: shown once, then unauthenticated users land on Login.
  useEffect(() => {
    let active = true;
    secureStorage
      .getItem(ONBOARDING_KEY)
      .then((value) => {
        if (active) setOnboardingComplete(value === 'true');
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setOnboardingLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Session restore + live auth events.
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let active = true;

    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        recoveryEvent.current = true;
        setIsRecovery(true);
      }
      if (event === 'SIGNED_OUT') {
        setIsRecovery(false);
        setProfile(null);
        if (!signingOut.current && hadSession.current) setNotice(SESSION_EXPIRED_NOTICE);
        signingOut.current = false;
      }
      hadSession.current = nextSession !== null;
      if (nextSession) {
        // A signed-in user has seen the app: after sign-out they land on Login, not onboarding.
        setOnboardingComplete(true);
        void secureStorage.setItem(ONBOARDING_KEY, 'true').catch(() => undefined);
      }
      setSession(nextSession);
      setStatus(nextSession ? 'signedIn' : 'signedOut');

      // A restored session may belong to a deleted or revoked account: confirm it with the server.
      // Deferred, because Supabase must not be called from inside this callback.
      if (event === 'INITIAL_SESSION' && nextSession) {
        setTimeout(() => {
          void supabase.auth.getUser().then(async ({ error }) => {
            if (!active || !error || !isSessionInvalidError(error)) return;
            await supabase.auth.signOut({ scope: 'local' });
            if (active) setNotice(SESSION_EXPIRED_NOTICE);
          });
        }, 0);
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const user = session?.user ?? null;
  const userId = user?.id ?? null;

  // Latest user for async work; token refreshes create a new user object for the same account.
  const userRef = useRef<User | null>(null);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const loadProfile = useCallback(async (): Promise<{ profile: Profile | null; error: string | null } | null> => {
    const supabase = getSupabase();
    const current = userRef.current;
    if (!supabase || !current) return null;
    try {
      return { profile: await fetchProfile(supabase, current), error: null };
    } catch (error) {
      return { profile: null, error: authErrorMessage(error) };
    }
  }, []);

  const applyProfile = useCallback((result: { profile: Profile | null; error: string | null }) => {
    if (result.profile) setProfile(result.profile);
    setProfileError(result.error);
  }, []);

  const reloadProfile = useCallback(async () => {
    const result = await loadProfile();
    if (result) applyProfile(result);
  }, [loadProfile, applyProfile]);

  // Load the profile once per signed-in account.
  useEffect(() => {
    if (!userId) return;
    let active = true;
    void loadProfile().then((result) => {
      if (active && result) applyProfile(result);
    });
    return () => {
      active = false;
    };
  }, [userId, loadProfile, applyProfile]);

  const completeOnboarding = useCallback(async () => {
    // Persist only: flipping state here would redirect the onboarding screen mid-navigation.
    await secureStorage.setItem(ONBOARDING_KEY, 'true').catch(() => undefined);
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<ActionResult> => {
    const supabase = getSupabase();
    if (!supabase) return notConfigured;
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: normalizeEmail(email), password });
      if (error) return { error: authErrorMessage(error) };
      setNotice(null);
      return { error: null };
    } catch (error) {
      return { error: authErrorMessage(error) };
    }
  }, []);

  const signUp = useCallback<AuthContextValue['signUp']>(async (input) => {
    const supabase = getSupabase();
    if (!supabase) return notConfigured;
    try {
      const { data, error } = await supabase.auth.signUp({
        email: normalizeEmail(input.email),
        password: input.password,
        options: {
          // Copied into public.profiles by the handle_new_user trigger.
          data: { first_name: normalizeName(input.firstName), last_name: normalizeName(input.lastName) },
          emailRedirectTo: authRedirectUrl(),
        },
      });
      if (error) return { error: authErrorMessage(error) };
      // With email confirmation on, no session is returned until the link is opened. Supabase also
      // answers this way for an email that is already registered, so nothing leaks either way.
      return { error: null, needsEmailConfirmation: data.session === null };
    } catch (error) {
      return { error: authErrorMessage(error) };
    }
  }, []);

  const requestPasswordReset = useCallback(async (email: string): Promise<ActionResult> => {
    const supabase = getSupabase();
    if (!supabase) return notConfigured;
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(normalizeEmail(email), {
        redirectTo: authRedirectUrl(),
      });
      if (error) return { error: authErrorMessage(error) };
      return { error: null };
    } catch (error) {
      return { error: authErrorMessage(error) };
    }
  }, []);

  const completeEmailLink = useCallback<AuthContextValue['completeEmailLink']>(async (params) => {
    const supabase = getSupabase();
    if (!supabase) return notConfigured;
    if (params.kind === 'error') return { error: params.message };
    if (params.kind === 'empty') return { error: 'This link is incomplete. Request a new one.' };
    recoveryEvent.current = false;
    try {
      if (params.kind === 'code') {
        // Supabase emits PASSWORD_RECOVERY during the exchange when the code came from a reset email.
        const { error } = await supabase.auth.exchangeCodeForSession(params.code);
        if (error) return { error: authErrorMessage(error) };
        return { error: null, recovery: recoveryEvent.current };
      }
      const { error } = await supabase.auth.verifyOtp({ token_hash: params.tokenHash, type: params.type });
      if (error) return { error: authErrorMessage(error) };
      const recovery = params.type === 'recovery' || recoveryEvent.current;
      if (recovery) setIsRecovery(true);
      return { error: null, recovery };
    } catch (error) {
      return { error: authErrorMessage(error) };
    }
  }, []);

  const finishPasswordRecovery = useCallback(async (newPassword: string): Promise<ActionResult> => {
    const supabase = getSupabase();
    if (!supabase) return notConfigured;
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { error: authErrorMessage(error) };
      setIsRecovery(false);
      return { error: null };
    } catch (error) {
      return { error: authErrorMessage(error) };
    }
  }, []);

  const changePassword = useCallback<AuthContextValue['changePassword']>(
    async (currentPassword, newPassword) => {
      const supabase = getSupabase();
      if (!supabase) return notConfigured;
      const email = session?.user.email;
      if (!email) return { error: SESSION_EXPIRED_NOTICE };
      try {
        // Prove knowledge of the current password before changing it.
        const check = await supabase.auth.signInWithPassword({ email, password: currentPassword });
        if (check.error) {
          return {
            error:
              check.error.code === 'invalid_credentials'
                ? 'Your current password is incorrect.'
                : authErrorMessage(check.error),
          };
        }
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) return { error: authErrorMessage(error) };
        return { error: null };
      } catch (error) {
        return { error: authErrorMessage(error) };
      }
    },
    [session],
  );

  const updateProfile = useCallback<AuthContextValue['updateProfile']>(
    async (input) => {
      const supabase = getSupabase();
      if (!supabase) return notConfigured;
      if (!user) return { error: SESSION_EXPIRED_NOTICE };
      try {
        const saved = await saveProfileNames(supabase, user, {
          firstName: normalizeName(input.firstName),
          lastName: normalizeName(input.lastName),
        });
        setProfile(saved);
        setProfileError(null);

        const email = normalizeEmail(input.email);
        if (email === normalizeEmail(user.email ?? '')) return { error: null, emailChangePending: false };
        const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: authRedirectUrl() });
        if (error) return { error: `Your name was saved, but the email was not changed. ${authErrorMessage(error)}` };
        return { error: null, emailChangePending: true };
      } catch (error) {
        return { error: authErrorMessage(error) };
      }
    },
    [user],
  );

  const signOut = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    signingOut.current = true;
    setNotice(null);
    // `local` clears this device first, so signing out works offline too.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) {
      signingOut.current = false;
      // Session was already unusable: make sure the UI reflects a signed-out state.
      setSession(null);
      setStatus('signedOut');
    }
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      status: onboardingLoaded ? status : 'loading',
      session,
      user,
      isRecovery,
      onboardingComplete,
      notice,
      clearNotice,
      profile,
      profileError,
      reloadProfile,
      completeOnboarding,
      signIn,
      signUp,
      requestPasswordReset,
      completeEmailLink,
      finishPasswordRecovery,
      changePassword,
      updateProfile,
      signOut,
    }),
    [
      onboardingLoaded,
      status,
      session,
      user,
      isRecovery,
      onboardingComplete,
      notice,
      clearNotice,
      profile,
      profileError,
      reloadProfile,
      completeOnboarding,
      signIn,
      signUp,
      requestPasswordReset,
      completeEmailLink,
      finishPasswordRecovery,
      changePassword,
      updateProfile,
      signOut,
    ],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
