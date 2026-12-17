import Constants from 'expo-constants';
import { StyleSheet, View } from 'react-native';

import { AppText, Card, Divider, FadeIn, ListItem, Screen, Section, Tag } from '@/components/ui';
import { BRAND } from '@/constants/brand';
import { colors, radius, spacing } from '@/theme';

const soon = <Tag label="Soon" />;

export default function ProfileScreen() {
  const version = Constants.expoConfig?.version ?? '—';

  return (
    <Screen title="Profile">
      <FadeIn>
        <Card style={styles.identity}>
          <View style={styles.avatar}>
            <AppText variant="heading" tone="accent">
              G
            </AppText>
          </View>
          <View style={styles.identityText}>
            <AppText variant="heading">Guest</AppText>
            <AppText variant="caption" tone="secondary">
              Sign in will arrive in a future update.
            </AppText>
          </View>
        </Card>
      </FadeIn>

      <FadeIn index={1}>
        <Section title="Account">
          <Card style={styles.list}>
            <ListItem icon="person-circle-outline" title="Personal information" accessory={soon} />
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
