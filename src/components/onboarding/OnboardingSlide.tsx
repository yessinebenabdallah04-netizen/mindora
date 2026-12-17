import { StyleSheet, View } from 'react-native';

import { AppText, Card, IconBadge } from '@/components/ui';
import type { OnboardingStep } from '@/constants/onboarding';
import { layout, spacing } from '@/theme';

type OnboardingSlideProps = {
  step: OnboardingStep;
  width: number;
};

export function OnboardingSlide({ step, width }: OnboardingSlideProps) {
  return (
    <View style={[styles.page, { width }]}>
      <Card style={styles.card}>
        <IconBadge name={step.icon} />
        <AppText variant="title">{step.title}</AppText>
        <AppText tone="secondary">{step.description}</AppText>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: layout.screenPadding, justifyContent: 'center' },
  card: { gap: spacing.sm, paddingVertical: spacing.xxl },
});
