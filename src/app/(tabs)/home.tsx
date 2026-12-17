import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AssessmentCard } from '@/components/tests/AssessmentCard';
import { AppText, BrandMark, Button, Card, FadeIn, ListItem, Screen, Section } from '@/components/ui';
import { BRAND } from '@/constants/brand';
import { ASSESSMENTS } from '@/constants/tests';
import { spacing } from '@/theme';

function greetingFor(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen() {
  const featured = ASSESSMENTS[0];

  return (
    <Screen>
      <FadeIn style={styles.header}>
        <BrandMark />
        <View style={styles.greeting}>
          <AppText tone="secondary">{greetingFor(new Date().getHours())}</AppText>
          <AppText variant="display">How is your mind today?</AppText>
        </View>
      </FadeIn>

      <FadeIn index={1}>
        <Card variant="brand" style={styles.hero}>
          <AppText variant="overline" tone="inverse" style={styles.heroOverline}>
            Your first step
          </AppText>
          <AppText variant="title" tone="inverse">
            {BRAND.slogan}
          </AppText>
          <Button label="Explore tests" variant="inverse" icon="arrow-forward" onPress={() => router.push('/tests')} />
        </Card>
      </FadeIn>

      {featured ? (
        <FadeIn index={2}>
          <Section title="Suggested for you">
            <AssessmentCard assessment={featured} />
          </Section>
        </FadeIn>
      ) : null}

      <FadeIn index={3}>
        <Section title="Keep going">
          <Card style={styles.links}>
            <ListItem
              icon="stats-chart-outline"
              title="Your progress"
              description="See how your wellbeing evolves."
              onPress={() => router.push('/progress')}
            />
            <ListItem
              icon="sparkles-outline"
              title="Ask the assistant"
              description="Practical guidance, tailored to you."
              onPress={() => router.push('/assistant')}
            />
          </Card>
        </Section>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xl },
  greeting: { gap: spacing.xxs },
  hero: { gap: spacing.md },
  heroOverline: { opacity: 0.75 },
  links: { paddingVertical: spacing.xs },
});
