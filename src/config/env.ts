/**
 * Public runtime configuration. Only EXPO_PUBLIC_* variables are inlined into the app bundle,
 * so never put secrets here. Values are read with static property access so Expo can inline them.
 */
export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
} as const;

export const isSupabaseConfigured = env.supabaseUrl !== '' && env.supabasePublishableKey !== '';
