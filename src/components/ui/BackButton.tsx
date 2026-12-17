import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { colors, spacing } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type BackButtonProps = {
  label?: string;
  /** Used when there is no screen to go back to (e.g. opened from a deep link). */
  fallback?: '/profile' | '/home';
};

export function BackButton({ label = 'Back', fallback = '/profile' }: BackButtonProps) {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={spacing.xs}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Icon name="chevron-back" size={20} color={colors.purple600} />
      <AppText variant="bodyStrong" tone="accent">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 2 },
  pressed: { opacity: 0.6 },
});
