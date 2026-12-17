import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, layout, spacing } from '@/theme';

import { AppText } from './AppText';

type ScreenProps = {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  /** Rendered above the title, e.g. a back button. */
  leading?: ReactNode;
  /** Content pinned under the scroll area, e.g. a composer. */
  footer?: ReactNode;
};

/** Standard tab screen: safe area, optional header, scrolling content with consistent spacing. */
export function Screen({ title, subtitle, leading, children, footer }: ScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {leading}
        {title ? (
          <View style={styles.header}>
            <AppText variant="title" accessibilityRole="header">
              {title}
            </AppText>
            {subtitle ? <AppText tone="secondary">{subtitle}</AppText> : null}
          </View>
        ) : null}
        {children}
      </ScrollView>
      {footer}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
  },
  header: { gap: spacing.xxs },
});
