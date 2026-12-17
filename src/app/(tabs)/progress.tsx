import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Button, Card, EmptyState, FadeIn, ListItem, Screen, Section } from '@/components/ui';
import { spacing } from '@/theme';

export default function ProgressScreen() {
  return (
    <Screen title="Progress" subtitle="Your results and trends will appear here over time.">
      <FadeIn>
        <EmptyState
          icon="analytics-outline"
          title="No results yet"
          description="Complete your first assessment to start building your wellbeing profile."
          action={<Button label="Browse tests" variant="secondary" onPress={() => router.push('/tests')} />}
        />
      </FadeIn>

      <FadeIn index={1}>
        <Section title="What you will see">
          <Card style={styles.list}>
            <ListItem icon="trending-up-outline" title="Trends" description="How your scores change week to week." />
            <ListItem icon="ribbon-outline" title="Strengths" description="The areas where you are already thriving." />
            <ListItem icon="flag-outline" title="Milestones" description="Small wins worth celebrating." />
          </Card>
        </Section>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingVertical: spacing.xs },
});
