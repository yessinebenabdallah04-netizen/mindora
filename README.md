# MINDORA

**Understand the Mind. Improve the Workplace.**

Cognitive wellness mobile app built with Expo (SDK 58), React Native, TypeScript and Expo Router.

## Getting started

```sh
npm install
npm start          # Expo dev server (press a / i / w for Android, iOS, web)
npm run typecheck  # TypeScript, strict mode
npm run doctor     # expo-doctor dependency checks
npm run build:web  # static web export into dist/
```

## Structure

```
src/
  app/                  Routes (Expo Router). Every file is a screen.
    index.tsx           Welcome / onboarding
    (tabs)/             Home, Tests, Progress, Assistant, Profile
  components/
    ui/                 Design-system primitives (AppText, Button, Card, Screen, ...)
    tests/ assistant/ onboarding/   Feature components
  constants/            Brand and static product content
  config/env.ts         Public runtime configuration (EXPO_PUBLIC_*)
  lib/supabase.ts       Supabase client, disabled until configured
  theme/                Colours, spacing, typography, shadows, motion
```

## Supabase

Copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_SUPABASE_URL` and
`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Until both are set, `getSupabase()` returns `null`.
No screen calls Supabase yet.

## Status: Phase 1 (foundation)

Implemented: welcome/onboarding, five-tab navigation, design system, and the initial UI of every
screen. Not implemented yet: authentication, assessment questionnaires and scoring, stored progress,
the AI assistant backend, and persisting onboarding completion. Screens show "Coming soon" or empty
states instead of placeholder data.
