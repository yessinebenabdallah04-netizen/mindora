import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

type Tone = 'error' | 'success' | 'info' | 'warning';

const toneStyle: Record<Tone, { background: string; color: string; icon: IconName }> = {
  error: { background: colors.dangerSoft, color: colors.danger, icon: 'alert-circle-outline' },
  success: { background: colors.successSoft, color: colors.success, icon: 'checkmark-circle-outline' },
  info: { background: colors.purple50, color: colors.purple600, icon: 'information-circle-outline' },
  warning: { background: colors.warningSoft, color: colors.warning, icon: 'warning-outline' },
};

type BannerProps = {
  message: string;
  tone?: Tone;
};

/** Inline feedback for a form or screen. Announced by screen readers when it appears. */
export function Banner({ message, tone = 'info' }: BannerProps) {
  const { background, color, icon } = toneStyle[tone];
  return (
    <View
      style={[styles.banner, { backgroundColor: background }]}
      accessibilityRole={tone === 'error' ? 'alert' : 'text'}
      accessibilityLiveRegion="polite"
    >
      <Icon name={icon} size={20} color={color} />
      <AppText variant="caption" style={[styles.text, { color }]}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  text: { flex: 1, fontWeight: '500' },
});
