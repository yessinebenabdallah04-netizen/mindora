import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type PagerDotsProps = {
  count: number;
  activeIndex: number;
};

export function PagerDots({ count, activeIndex }: PagerDotsProps) {
  return (
    <View
      style={styles.row}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: count, now: activeIndex + 1 }}
    >
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={[styles.dot, index === activeIndex && styles.active]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs, justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.border },
  active: { width: 24, backgroundColor: colors.purple600 },
});
