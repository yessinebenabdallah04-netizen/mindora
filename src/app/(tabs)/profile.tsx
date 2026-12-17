import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';

import {
  AppText,
  Banner,
  Button,
  Card,
  Divider,
  FadeIn,
  ListItem,
  Screen,
  Section,
  Tag,
} from '@/components/ui';
import { BRAND } from '@/constants/brand';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors, radius, spacing } from '@/theme';

const soon = <Tag label="Soon" />;

function initials(firstName: string, lastName: string, email: string): string {
  const letters = `${firstName.charAt(0)}${lastName.charAt(0)}`.trim();
  return (letters || email.charAt(0) || '?').toUpperCase();
}

function confirmSignOut(onConfirm: () => void) {
  const message = 'You will need your email and password to sign in again.';
  if (Platform.OS === 'web') {
    // Alert has no buttons on web.
    if (globalThis.confirm?.(`Sign out?\n\n${message}`) ?? true) onConfirm();
    return;
  }
  Alert.alert('Sign out?', message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign out', style: 'destructive', onPress: onConfirm },
  ]);
}

export default function ProfileScreen() {
  const { profile, profileError, user, signOut, reloadProfile } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const version = Constants.expoConfig?.version ?? '—';

  const firstName = profile?.firstName ?? '';
  const lastName = profile?.lastName ?? '';
  const email = profile?.email || user?.email || '';
  const fullName = `${firstName} ${lastName}`.trim();

  const handleSignOut = () =>
    confirmSignOut(() => {
      setSigningOut(true);
      // The navigator returns to Login once the session is cleared.
      void signOut().finally(() => setSigningOut(false));
    });

  return (
    <Screen title="Profile">
      <FadeIn>
        <Card style={styles.identity}>
          <View style={styles.avatar}>
            <AppText variant="heading" tone="accent">
              {initials(firstName, lastName, email)}
            </AppText>
          </View>
          <View style={styles.identityText}>
            <AppText variant="heading" numberOfLines={1}>
              {fullName || 'Your profile'}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {email}
            </AppText>
          </View>
        </Card>
      </FadeIn>

      {profileError ? (
        <FadeIn>
          <Banner tone="error" message={profileError} />
          <Button label="Try again" variant="ghost" onPress={() => void reloadProfile()} />
        </FadeIn>
      ) : null}

      <FadeIn index={1}>
        <Section title="Account">
          <Card style={styles.list}>
            <ListItem
              icon="person-circle-outline"
              title="Personal information"
              description="Name and email"
              onPress={() => router.push('/account/edit')}
            />
            <Divider />
            <ListItem
              icon="lock-closed-outline"
              title="Password"
              description="Change your password"
              onPress={() => router.push('/account/password')}
            />
            <Divider />
            <ListItem icon="notifications-outline" title="Notifications" accessory={soon} />
            <Divider />
            <ListItem icon="shield-checkmark-outline" title="Privacy & data" accessory={soon} />
          </Card>
        </Section>
      </FadeIn>

      <FadeIn index={2}>
        <Section title="About">
          <Card style={styles.list}>
            <ListItem
              icon="information-circle-outline"
              title={BRAND.name}
              description={BRAND.slogan}
              accessory={
                <AppText variant="caption" tone="muted">
                  v{version}
                </AppText>
              }
            />
          </Card>
        </Section>
      </FadeIn>

      <FadeIn index={3}>
        <Button label="Sign out" variant="secondary" icon="log-out-outline" onPress={handleSignOut} loading={signingOut} fullWidth />
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.purple100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: { flex: 1, gap: 2 },
  list: { paddingVertical: spacing.xs },
});
