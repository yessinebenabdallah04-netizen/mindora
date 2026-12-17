import { StyleSheet, View } from 'react-native';

import { Composer } from '@/components/assistant/Composer';
import { SuggestionChip } from '@/components/assistant/SuggestionChip';
import { AppText, Card, FadeIn, IconBadge, Screen, Section, Tag } from '@/components/ui';
import { ASSISTANT_TOPICS } from '@/constants/assistant';
import { spacing } from '@/theme';

export default function AssistantScreen() {
  return (
    <Screen
      title="AI Assistant"
      subtitle="A calm space to reflect and get practical guidance."
      footer={<Composer placeholder="The assistant will be available soon" />}
    >
      <FadeIn>
        <Card style={styles.intro}>
          <View style={styles.introTop}>
            <IconBadge name="sparkles" />
            <Tag label="Coming soon" tone="accent" />
          </View>
          <AppText variant="heading">Your personal wellbeing guide</AppText>
          <AppText tone="secondary">
            Soon you will be able to ask questions, explore your results and receive suggestions
            designed around your workday.
          </AppText>
        </Card>
      </FadeIn>

      <FadeIn index={1}>
        <Section title="You will be able to ask">
          {ASSISTANT_TOPICS.map((topic) => (
            <SuggestionChip key={topic} label={topic} />
          ))}
        </Section>
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: spacing.sm },
  introTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
});
