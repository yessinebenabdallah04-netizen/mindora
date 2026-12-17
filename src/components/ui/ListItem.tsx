import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { IconBadge } from './IconBadge';

type ListItemProps = {
  icon: IconName;
  title: string;
  description?: string;
  /** Rendered on the right, e.g. a tag. Defaults to a chevron when the row is pressable. */
  accessory?: ReactNode;
  onPress?: () => void;
};

export function ListItem({ icon, title, description, accessory, onPress }: ListItemProps) {
  const trailing =
    accessory ?? (onPress ? <Icon name="chevron-forward" size={18} color={colors.textMuted} /> : null);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <IconBadge name={icon} size="sm" />
      <View style={styles.text}>
        <AppText variant="bodyStrong">{title}</AppText>
        {description ? (
          <AppText variant="caption" tone="secondary">
            {description}
          </AppText>
        ) : null}
      </View>
      {trailing}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  pressed: { opacity: 0.6 },
  text: { flex: 1, gap: 2 },
});
