import { StyleSheet, View } from 'react-native';

import { AppText, Card, IconBadge, Icon, Tag } from '@/components/ui';
import type { AssessmentDefinition } from '@/constants/tests';
import { colors, spacing } from '@/theme';

type AssessmentCardProps = {
  assessment: AssessmentDefinition;
};

/** Read-only for now: assessments open once questionnaires are implemented. */
export function AssessmentCard({ assessment }: AssessmentCardProps) {
  return (
    <Card style={styles.card}>
      <View style={styles.top}>
        <IconBadge name={assessment.icon} />
        <Tag label="Coming soon" />
      </View>
      <View style={styles.text}>
        <AppText variant="heading">{assessment.title}</AppText>
        <AppText tone="secondary">{assessment.description}</AppText>
      </View>
      <View style={styles.meta}>
        <Icon name="time-outline" size={14} color={colors.textMuted} />
        <AppText variant="caption" tone="muted">
          About {assessment.durationMinutes} min
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  text: { gap: spacing.xxs },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
});
