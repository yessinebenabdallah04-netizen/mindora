import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { BRAND } from '@/constants/brand';
import { colors, gradients, spacing } from '@/theme';

import { AppText } from './AppText';

type BrandMarkProps = {
  size?: 'sm' | 'lg';
};

const markSize = { sm: 28, lg: 56 } as const;

/** Logo placeholder: gradient monogram + wordmark, until final brand assets exist. */
export function BrandMark({ size = 'sm' }: BrandMarkProps) {
  const dimension = markSize[size];
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel={BRAND.name}>
      <LinearGradient
        colors={gradients.brand}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.mark, { width: dimension, height: dimension, borderRadius: dimension / 3 }]}
      >
        <AppText
          variant={size === 'lg' ? 'title' : 'bodyStrong'}
          tone="inverse"
          importantForAccessibility="no"
        >
          M
        </AppText>
      </LinearGradient>
      <AppText variant={size === 'lg' ? 'title' : 'heading'} style={styles.wordmark}>
        {BRAND.name}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  mark: { alignItems: 'center', justifyContent: 'center' },
  wordmark: { letterSpacing: 2, color: colors.navy900 },
});
