import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AuthScreen } from '@/components/auth/AuthScreen';
import { AppText, Banner, Button } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { parseCallbackParams } from '@/features/auth/linking';
import { colors, spacing } from '@/theme';

/**
 * Landing route for links in auth emails (sign-up confirmation, password recovery, email change).
 * It exchanges the one-time code for a session, then sends the user to the right place once.
 */
export default function AuthCallbackScreen() {
  const params = useLocalSearchParams();
  const { completeEmailLink, status } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const handled = useRef(false);

  useEffect(() => {
    // Wait for the stored session to load, and run exactly once (links are single-use).
    if (status === 'loading' || handled.current) return;
    handled.current = true;
    void completeEmailLink(parseCallbackParams(params)).then((result) => {
      if (result.error !== null) {
        setError(result.error);
        return;
      }
      router.replace(result.recovery ? '/reset-password' : '/home');
    });
  }, [status, params, completeEmailLink]);

  if (error) {
    return (
      <AuthScreen title="Link not valid" subtitle="We could not verify this link.">
        <Banner tone="error" message={error} />
        <Button
          label={status === 'signedIn' ? 'Go to home' : 'Back to sign in'}
          icon="arrow-forward"
          onPress={() => router.replace(status === 'signedIn' ? '/home' : '/login')}
          fullWidth
        />
        {status !== 'signedIn' ? (
          <Button
            label="Request a new reset link"
            variant="ghost"
            onPress={() => router.replace('/forgot-password')}
            fullWidth
          />
        ) : null}
      </AuthScreen>
    );
  }

  return (
    <View style={styles.center} accessibilityLabel="Verifying your link" accessibilityRole="progressbar">
      <ActivityIndicator color={colors.purple600} size="large" />
      <AppText tone="secondary">Verifying your link…</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: colors.background,
  },
});
