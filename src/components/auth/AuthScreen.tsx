import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, BrandMark, FadeIn, Icon } from '@/components/ui';
import { colors, gradients, layout, spacing } from '@/theme';

type AuthScreenProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Shows a back arrow (to the previous screen, or Login when opened directly from a link). */
  showBack?: boolean;
  footer?: ReactNode;
};

/** Shared frame for sign-in, sign-up and password screens: brand header, keyboard-safe scroll. */
export function AuthScreen({ title, subtitle, children, showBack = false, footer }: AuthScreenProps) {
  return (
    <LinearGradient colors={gradients.soft} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.column}>
              <View style={styles.topBar}>
                {showBack ? (
                  <Pressable
                    onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))}
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                    hitSlop={spacing.sm}
                    style={styles.back}
                  >
                    <Icon name="chevron-back" size={22} color={colors.navy900} />
                  </Pressable>
                ) : null}
                <BrandMark />
              </View>

              <FadeIn style={styles.header}>
                <AppText variant="display" accessibilityRole="header">
                  {title}
                </AppText>
                {subtitle ? <AppText tone="secondary">{subtitle}</AppText> : null}
              </FadeIn>

              <FadeIn index={1} style={styles.body}>
                {children}
              </FadeIn>

              {footer ? <View style={styles.footer}>{footer}</View> : null}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  // Comfortable reading width on tablets and the web.
  column: { width: '100%', maxWidth: 460, alignSelf: 'center', flexGrow: 1, gap: spacing.xl },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  header: { gap: spacing.xs },
  body: { gap: spacing.md },
  footer: { marginTop: 'auto', alignItems: 'center', gap: spacing.xs },
});
