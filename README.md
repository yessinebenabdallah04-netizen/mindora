# MINDORA

**Understand the Mind. Improve the Workplace.**

Cognitive wellness mobile app built with Expo (SDK 58), React Native, TypeScript and Expo Router.

## Getting started

```sh
npm install
npm start          # Expo dev server (press a / i / w for Android, iOS, web)
npm run typecheck  # TypeScript, strict mode
npm run lint       # ESLint (eslint-config-expo)
npm test           # Jest unit and navigation tests (jest-expo)
npm run test:db    # migration + Row Level Security checks on an in-process Postgres
npm run doctor     # expo-doctor dependency checks
npm run build:web  # static web export into dist/
```

## Structure

```
src/
  app/                  Routes (Expo Router). Every file is a screen.
    _layout.tsx         Auth provider + protected route guards
    index.tsx           Welcome / onboarding (first launch only)
    (auth)/             Login, Register, Forgot password (signed out only)
    reset-password.tsx  New password after a recovery link
    auth/callback.tsx   Landing route for links in auth emails
    (tabs)/             Home, Tests, Progress, Assistant, Profile (signed in only)
    account/            Edit personal information, change password
  components/
    ui/                 Design-system primitives (AppText, Button, Card, Screen, TextField, Banner, ...)
    auth/ tests/ assistant/ onboarding/   Feature components
  constants/            Brand and static product content
  features/auth/        AuthProvider (session state), validation, error messages, email links
  features/profile/     profiles table access
  config/env.ts         Public runtime configuration (EXPO_PUBLIC_*)
  lib/supabase.ts       The single Supabase client, disabled until configured
  lib/secureStorage.ts  Encrypted session storage (SecureStore on iOS/Android, localStorage on web)
  testing/              In-memory Supabase fake used by the tests
  theme/                Colours, spacing, typography, shadows, motion
supabase/
  migrations/           SQL migrations (profiles table, RLS, sign-up trigger)
  tests/                RLS checks run by `npm run test:db`
```

## Supabase setup

Authentication and profiles use [Supabase](https://supabase.com). Until the project is configured,
`getSupabase()` returns `null`, the app still runs, and the sign-in screens show a notice instead of
pretending to sign anyone in.

### 1. Environment variables

Copy `.env.example` to `.env.local` (git-ignored) and fill in, from **Project Settings > API**:

| Variable | Value |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Project URL, e.g. `https://abcd1234.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key (`sb_publishable_...`), or the legacy `anon` key |

Restart `npm start` after changing them. Never use the `service_role` / secret key in the app:
`EXPO_PUBLIC_*` values are embedded in the bundle. Data is protected by Row Level Security instead.

### 2. Database migration

Apply `supabase/migrations/20261217150000_create_profiles.sql`, either with the Supabase CLI
(`supabase link` then `supabase db push`) or by pasting it into the dashboard's SQL editor. It creates:

- `public.profiles` with `id` (= `auth.users.id`, cascade delete), `first_name`, `last_name`,
  `created_at`, `updated_at`. No password or email column: credentials stay in Supabase Auth and the
  email is read from the session.
- **Row Level Security** enabled, with policies so a signed-in user can only `select`, `insert` and
  `update` the row whose `id = auth.uid()`. There is no delete policy, `anon` has no access, and
  `authenticated` can only update `first_name` and `last_name`.
- `handle_new_user`, a trigger on `auth.users` that creates the profile from the `first_name` /
  `last_name` sign-up metadata (trimmed, max 50 characters).
- An `updated_at` trigger.

The migration is idempotent. `npm run test:db` applies it to an in-process Postgres (PGlite) with a
stand-in for Supabase's `auth` schema and checks every policy above.

### 3. Auth settings (dashboard: Authentication)

- **URL Configuration > Redirect URLs**: add every place the app runs, so links in auth emails
  (confirm sign-up, reset password, change email) return to `/auth/callback`:
  - `mindora://auth/callback` (development and store builds)
  - `exp://**` (Expo Go during development)
  - `http://localhost:8081/auth/callback` (web dev server) and your production web origin
- **Sign In / Providers > Email**: keep "Confirm email" on for production. With it on, registration
  shows "Check your inbox"; with it off, the user is signed in straight away.
- Email links use the PKCE flow: the link must be opened on the device where it was requested.
  To allow opening them anywhere, change the email templates to link to
  `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery` (or `type=signup`, `type=email_change`);
  `/auth/callback` accepts both forms.
- Optional: set the minimum password length to 8 and require upper case, lower case and digits, to
  match the app's own validation.

## Authentication (Phase 2)

- **Screens**: Login, Create account (first name, last name, email, password, confirmation), Forgot
  password, Reset password (after the email link), Profile (name and email), Personal information
  (edit names and email; a new email is confirmed by link), Password (requires the current password),
  Sign out.
- **Validation** lives in `src/features/auth/validation.ts` and runs before any request; Supabase
  errors are mapped to plain messages in `src/features/auth/errors.ts`.
- **Sessions** are persisted encrypted with `expo-secure-store` (Keychain / Keystore, split into
  chunks below the platform size limit) and in `localStorage` on web. They are restored on launch
  while the splash screen stays up, refreshed automatically while the app is in the foreground, and
  checked with the server on launch: a revoked, expired or deleted account is signed out and sees
  "Your session has expired".
- **Routing** uses Expo Router protected routes in `src/app/_layout.tsx`. Signed-out users can only
  reach onboarding (first launch), Login, Register and Forgot password; signed-in users only the tabs
  and account screens; a recovery link unlocks only Reset password. When the session changes, the
  router moves to the first allowed screen, so there are no redirect loops.
- **Sign out** clears the session on this device first (works offline), then revokes it on the server.

## Status

Phase 1 (foundation): welcome/onboarding, five-tab navigation, design system, first UI of every screen.

Phase 2 (authentication and user profiles): done as described above. It needs a Supabase project
(steps 1 to 3) to run against real accounts; the tests use an in-memory fake.

Not implemented yet: assessment questionnaires and scoring, stored progress, and the AI assistant
backend. Those screens show "Coming soon" or empty states instead of placeholder data.
