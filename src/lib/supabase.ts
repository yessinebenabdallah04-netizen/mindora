import { AppState, Platform } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { env, isSupabaseConfigured } from '@/config/env';

import { secureStorage } from './secureStorage';

let client: SupabaseClient | null = null;

/**
 * Returns the one shared Supabase client, or `null` while the project is not configured
 * (see `.env.example`). Only the public URL and publishable (anon) key are used here: the
 * service-role key must never ship in the app.
 */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (client) return client;

  client = createClient(env.supabaseUrl, env.supabasePublishableKey, {
    auth: {
      storage: secureStorage,
      autoRefreshToken: true,
      persistSession: true,
      // Links from auth emails are handled by the /auth/callback route instead.
      detectSessionInUrl: false,
      // PKCE: email links carry a one-time code that only this device can exchange.
      flowType: 'pkce',
    },
  });

  // On native, timers are paused in the background, so refresh tokens only while the app is
  // in the foreground (Supabase's recommendation for React Native).
  if (Platform.OS !== 'web') {
    const auth = client.auth;
    AppState.addEventListener('change', (state) => {
      if (state === 'active') void auth.startAutoRefresh();
      else void auth.stopAutoRefresh();
    });
  }

  return client;
}
