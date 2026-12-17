import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';

type TagProps = {
  label: string;
  tone?: 'neutral' | 'accent' | 'warning';
};

const palette = {
  neutral: { background: colors.background, text: colors.textSecondary },
  accent: { background: colors.purple100, text: colors.purple600 },
  warning: { background: colors.warningSoft, text: colors.warning },
} as const;

export function Tag({ label, tone = 'neutral' }: TagProps) {
  const { background, text } = palette[tone];
  return (
    <View style={[styles.tag, { backgroundColor: background }]}>
      <AppText variant="overline" style={{ color: text }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
  },
});
