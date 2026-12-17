import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { colors } from '@/theme';

// Keep the native splash visible until the stored session has been restored.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <SplashController />
      <RootNavigator />
    </AuthProvider>
  );
}

function SplashController() {
  const { status } = useAuth();
  if (status !== 'loading') SplashScreen.hide();
  return null;
}

/**
 * Route access is declared once, here, with protected screens:
 * - signed out: onboarding (until completed once), then login, register, forgot password
 * - signed in from a recovery link: reset password only
 * - signed in: the tabs and account screens
 * When a guard flips (sign in, sign out, expiry), Expo Router moves to the first screen that
 * is available, so redirects never loop. /auth/callback is always reachable for email links.
 */
function RootNavigator() {
  const { status, isRecovery, onboardingComplete } = useAuth();
  const signedIn = status === 'signedIn';

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'fade',
      }}
    >
      <Stack.Protected guard={!signedIn}>
        <Stack.Protected guard={!onboardingComplete}>
          <Stack.Screen name="index" />
        </Stack.Protected>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>

      <Stack.Protected guard={signedIn && isRecovery}>
        <Stack.Screen name="reset-password" />
      </Stack.Protected>

      <Stack.Protected guard={signedIn && !isRecovery}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="account/edit" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="account/password" options={{ animation: 'slide_from_right' }} />
      </Stack.Protected>

      <Stack.Screen name="auth/callback" />
    </Stack>
  );
}
