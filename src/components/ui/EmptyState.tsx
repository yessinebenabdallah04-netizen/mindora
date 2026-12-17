import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AppText } from './AppText';
import { Card } from './Card';
import { IconBadge } from './IconBadge';
import type { IconName } from './Icon';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  description: string;
  action?: ReactNode;
};

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <Card style={styles.card}>
      <IconBadge name={icon} />
      <View style={styles.text}>
        <AppText variant="heading" align='center'>
          {title}
        </AppText>
        <AppText tone="secondary" align='center'>
          {description}
        </AppText>
      </View>
      {action ? <View style={styles.action}>{action}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  text: { gap: spacing.xxs, maxWidth: 300 },
  action: { alignSelf: 'center' },
});
