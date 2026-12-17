import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import { Icon, type IconName } from './Icon';

type IconBadgeProps = {
  name: IconName;
  size?: 'sm' | 'md';
  tone?: 'accent' | 'inverse';
};

const dimensions = { sm: { box: 36, icon: 18 }, md: { box: 44, icon: 22 } } as const;

export function IconBadge({ name, size = 'md', tone = 'accent' }: IconBadgeProps) {
  const { box, icon } = dimensions[size];
  const inverse = tone === 'inverse';
  return (
    <View
      style={[
        styles.badge,
        { width: box, height: box },
        inverse ? styles.inverse : styles.accent,
      ]}
    >
      <Icon name={name} size={icon} color={inverse ? colors.textInverse : colors.purple600} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accent: { backgroundColor: colors.purple100 },
  inverse: { backgroundColor: 'rgba(255, 255, 255, 0.16)' },
});
