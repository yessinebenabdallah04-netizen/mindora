import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { createFakeSupabase, type FakeSupabase } from '@/testing/fakeSupabase';

let mockFake: FakeSupabase;

jest.mock('@/config/env', () => ({
  env: { supabaseUrl: 'https://example.supabase.co', supabasePublishableKey: 'sb_publishable_test' },
  isSupabaseConfigured: true,
}));
jest.mock('@/lib/supabase', () => ({ getSupabase: () => mockFake.client }));

const APP_DIR = './src/app';
const PASSWORD = 'Str0ngPass';

async function markOnboardingSeen() {
  await SecureStore.setItemAsync('mindora.onboarding-complete.0', 'true');
  await SecureStore.setItemAsync('mindora.onboarding-complete.n', '1');
}

function clearSecureStore() {
  (SecureStore as unknown as { __data: Map<string, string> }).__data.clear();
}

async function openApp(initialUrl: string) {
  return renderRouter(APP_DIR, { initialUrl });
}

/** Opens the app with a restored session, waits for Home, then navigates in-app. */
async function openSignedIn(path: string) {
  const app = await openApp('/home');
  await screen.findByText('How is your mind today?');
  await act(async () => {
    router.push(path as never);
  });
  return app;
}

beforeEach(() => {
  clearSecureStore();
  mockFake = createFakeSupabase();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('protected routes', () => {
  it('shows onboarding to a first-time visitor and never Home', async () => {
    const app = await openApp('/home');
    await screen.findByText('Get started', {}, { timeout: 3000 }).catch(() => screen.findByText('Continue'));
    expect(app.getPathname()).toBe('/');
    expect(screen.queryByText('How is your mind today?')).toBeNull();
  });

  it('redirects unauthenticated users to Login once onboarding was seen', async () => {
    await markOnboardingSeen();
    const app = await openApp('/profile');
    await screen.findByText('Welcome back');
    expect(app.getPathname()).toBe('/login');
  });

  it('keeps signed-in users away from Login', async () => {
    mockFake.seedAccount('amira@example.com', PASSWORD);
    mockFake.restoreSession('amira@example.com');
    const app = await openApp('/login');
    await screen.findByText('How is your mind today?');
    expect(app.getPathname()).toBe('/home');
  });
});

describe('login', () => {
  beforeEach(markOnboardingSeen);

  it('validates the form before calling Supabase', async () => {
    const signIn = jest.spyOn(mockFake.client.auth, 'signInWithPassword');
    await openApp('/login');
    await fireEvent.press(await screen.findByText('Sign in'));
    expect(await screen.findByText('Enter your email address.')).toBeTruthy();
    expect(screen.getByText('Enter your password.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Email'), 'not-an-email');
    await fireEvent.press(screen.getByText('Sign in'));
    expect(await screen.findByText('Enter a valid email address, like name@example.com.')).toBeTruthy();
    expect(signIn).not.toHaveBeenCalled();
  });

  it('explains wrong credentials', async () => {
    mockFake.seedAccount('amira@example.com', PASSWORD);
    await openApp('/login');
    await fireEvent.changeText(await screen.findByLabelText('Email'), 'amira@example.com');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'WrongPass1');
    await fireEvent.press(screen.getByText('Sign in'));
    expect(await screen.findByText('Email or password is incorrect.')).toBeTruthy();
    expect(screen.queryByText('How is your mind today?')).toBeNull();
  });

  it('signs in and lands on Home', async () => {
    mockFake.seedAccount('amira@example.com', PASSWORD);
    const app = await openApp('/login');
    await fireEvent.changeText(await screen.findByLabelText('Email'), '  Amira@Example.com ');
    await fireEvent.changeText(screen.getByLabelText('Password'), PASSWORD);
    await fireEvent.press(screen.getByText('Sign in'));
    await screen.findByText('How is your mind today?');
    expect(app.getPathname()).toBe('/home');
  });
});

describe('registration', () => {
  beforeEach(markOnboardingSeen);

  async function fillRegistration(overrides: Partial<Record<string, string>> = {}) {
    const values = {
      'First name': 'Amira',
      'Last name': 'Ben Salah',
      Email: 'amira@example.com',
      Password: PASSWORD,
      'Confirm password': PASSWORD,
      ...overrides,
    };
    for (const [label, value] of Object.entries(values)) {
      await fireEvent.changeText(await screen.findByLabelText(label), value);
    }
  }

  it('shows every validation error', async () => {
    await openApp('/register');
    await fillRegistration({ 'First name': '', Email: 'bad', Password: 'weak', 'Confirm password': 'other' });
    await fireEvent.press(screen.getByText('Create account'));
    expect(await screen.findByText('First name is required.')).toBeTruthy();
    expect(screen.getByText('Enter a valid email address, like name@example.com.')).toBeTruthy();
    expect(screen.getByText('Use at least 8 characters.')).toBeTruthy();
    expect(screen.getByText('Passwords do not match.')).toBeTruthy();
    expect(mockFake.calls.signUp).toHaveLength(0);
  });

  it('creates the account with names as metadata and opens Home', async () => {
    const app = await openApp('/register');
    await fillRegistration();
    await fireEvent.press(screen.getByText('Create account'));
    await screen.findByText('How is your mind today?');
    expect(app.getPathname()).toBe('/home');
    expect(mockFake.calls.signUp[0]).toMatchObject({
      email: 'amira@example.com',
      data: { first_name: 'Amira', last_name: 'Ben Salah' },
    });
    expect(mockFake.calls.signUp[0]?.emailRedirectTo).toContain('auth/callback');
  });

  it('asks to confirm the email when the project requires it', async () => {
    mockFake = createFakeSupabase({ requireEmailConfirmation: true });
    await openApp('/register');
    await fillRegistration();
    await fireEvent.press(screen.getByText('Create account'));
    expect(await screen.findByText('Check your inbox')).toBeTruthy();
    expect(mockFake.session).toBeNull();
  });

  it('reports an existing account', async () => {
    mockFake.seedAccount('amira@example.com', PASSWORD);
    await openApp('/register');
    await fillRegistration();
    await fireEvent.press(screen.getByText('Create account'));
    expect(await screen.findByText('An account with this email already exists. Sign in instead.')).toBeTruthy();
  });
});

describe('session management', () => {
  it('restores a persisted session straight into Home', async () => {
    mockFake.seedAccount('amira@example.com', PASSWORD);
    mockFake.restoreSession('amira@example.com');
    const app = await openApp('/');
    await screen.findByText('How is your mind today?');
    expect(app.getPathname()).toBe('/home');
  });

  it('signs out an expired or revoked session and explains why', async () => {
    mockFake.seedAccount('amira@example.com', PASSWORD);
    mockFake.restoreSession('amira@example.com');
    mockFake.rejectSession();
    const app = await openApp('/home');
    expect(await screen.findByText('Your session has expired. Please sign in again.')).toBeTruthy();
    expect(app.getPathname()).toBe('/login');
    expect(mockFake.calls.signOut).toEqual([{ scope: 'local' }]);
  });

  it('logs out from the profile and returns to Login', async () => {
    jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      buttons?.find((button) => button.style === 'destructive')?.onPress?.();
    });
    mockFake.seedAccount('amira@example.com', PASSWORD);
    mockFake.restoreSession('amira@example.com');
    const app = await openSignedIn('/profile');
    await fireEvent.press(await screen.findByText('Sign out'));
    await screen.findByText('Welcome back');
    expect(app.getPathname()).toBe('/login');
    expect(mockFake.session).toBeNull();
    // A deliberate sign-out is not reported as an expiry.
    expect(screen.queryByText('Your session has expired. Please sign in again.')).toBeNull();
  });
});

describe('password recovery', () => {
  beforeEach(markOnboardingSeen);

  it('sends a reset email with the app callback URL', async () => {
    mockFake.seedAccount('amira@example.com', PASSWORD);
    await openApp('/forgot-password');
    await fireEvent.press(await screen.findByText('Send reset link'));
    expect(await screen.findByText('Enter your email address.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Email'), 'amira@example.com');
    await fireEvent.press(screen.getByText('Send reset link'));
    expect(await screen.findByText('Check your inbox')).toBeTruthy();
    expect(mockFake.calls.resetPasswordForEmail[0]?.email).toBe('amira@example.com');
    expect(mockFake.calls.resetPasswordForEmail[0]?.redirectTo).toContain('auth/callback');
  });

  it('opens the reset screen from the email link, then Home after saving', async () => {
    mockFake.seedAccount('amira@example.com', 'OldPassw0rd');
    await mockFake.client.auth.resetPasswordForEmail('amira@example.com', {});
    const app = await openApp('/auth/callback?code=recovery-amira@example.com');

    await screen.findByText('Choose a new password');
    expect(app.getPathname()).toBe('/reset-password');

    await fireEvent.changeText(screen.getByLabelText('New password'), 'weak');
    await fireEvent.press(screen.getByText('Save new password'));
    expect(await screen.findByText('Use at least 8 characters.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('New password'), 'N3wPassword');
    await fireEvent.changeText(screen.getByLabelText('Confirm new password'), 'N3wPassword');
    await fireEvent.press(screen.getByText('Save new password'));
    await screen.findByText('How is your mind today?');
    expect(app.getPathname()).toBe('/home');
    expect(mockFake.accounts.get('amira@example.com')?.password).toBe('N3wPassword');
  });

  it('rejects an invalid or reused link', async () => {
    await openApp('/auth/callback?code=unknown');
    expect(await screen.findByText('Link not valid')).toBeTruthy();
    expect(
      screen.getByText('This link must be opened on the device where you requested it. Request a new one from this device.'),
    ).toBeTruthy();
  });

  it('cannot open the reset screen without a recovery link', async () => {
    const app = await openApp('/reset-password');
    await screen.findByText('Welcome back');
    expect(app.getPathname()).toBe('/login');
  });
});

describe('profile', () => {
  beforeEach(() => {
    mockFake.seedAccount('amira@example.com', PASSWORD);
    mockFake.restoreSession('amira@example.com');
  });

  it('shows the name and email from the profile', async () => {
    await openSignedIn('/profile');
    expect(await screen.findByText('Amira Ben Salah')).toBeTruthy();
    expect(screen.getByText('amira@example.com')).toBeTruthy();
  });

  it('updates personal information', async () => {
    const app = await openSignedIn('/profile');
    await screen.findByText('Amira Ben Salah');
    await fireEvent.press(screen.getByText('Personal information'));

    const firstName = await screen.findByLabelText('First name');
    await fireEvent.changeText(firstName, '');
    await fireEvent.press(screen.getByText('Save changes'));
    expect(await screen.findByText('First name is required.')).toBeTruthy();

    await fireEvent.changeText(firstName, 'Yasmine');
    await fireEvent.changeText(screen.getByLabelText('Last name'), 'Trabelsi');
    await fireEvent.press(screen.getByText('Save changes'));

    await screen.findByText('Yasmine Trabelsi');
    expect(app.getPathname()).toBe('/profile');
    const id = mockFake.accounts.get('amira@example.com')?.id ?? '';
    expect(mockFake.profiles.get(id)).toMatchObject({ first_name: 'Yasmine', last_name: 'Trabelsi' });
  });

  it('changes the password only with the correct current password', async () => {
    await openSignedIn('/account/password');
    await fireEvent.changeText(await screen.findByLabelText('Current password'), 'NotMyPass1');
    await fireEvent.changeText(screen.getByLabelText('New password'), 'An0therPass');
    await fireEvent.changeText(screen.getByLabelText('Confirm new password'), 'An0therPass');
    await fireEvent.press(screen.getByText('Update password'));
    expect(await screen.findByText('Your current password is incorrect.')).toBeTruthy();
    expect(mockFake.accounts.get('amira@example.com')?.password).toBe(PASSWORD);

    await fireEvent.changeText(screen.getByLabelText('Current password'), PASSWORD);
    await fireEvent.changeText(screen.getByLabelText('New password'), 'An0therPass');
    await fireEvent.changeText(screen.getByLabelText('Confirm new password'), 'An0therPass');
    await fireEvent.press(screen.getByText('Update password'));
    expect(await screen.findByText('Your password was updated.')).toBeTruthy();
    expect(mockFake.accounts.get('amira@example.com')?.password).toBe('An0therPass');
  });
});
