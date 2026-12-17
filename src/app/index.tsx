import { useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OnboardingSlide } from '@/components/onboarding/OnboardingSlide';
import { PagerDots } from '@/components/onboarding/PagerDots';
import { AppText, BrandMark, Button, FadeIn } from '@/components/ui';
import { BRAND } from '@/constants/brand';
import { ONBOARDING_STEPS, type OnboardingStep } from '@/constants/onboarding';
import { useAuth } from '@/features/auth/AuthProvider';
import { gradients, layout, spacing } from '@/theme';

/**
 * Welcome / onboarding, shown to signed-out users until they finish it once.
 * Afterwards the root layout hides it and signed-out users land on Login.
 */
export default function WelcomeScreen() {
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<OnboardingStep>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const isLast = activeIndex === ONBOARDING_STEPS.length - 1;
  const { status, completeOnboarding } = useAuth();

  const leaveOnboarding = (destination: '/register' | '/login') => {
    void completeOnboarding();
    router.push(destination);
  };

  if (status === 'loading') return <LinearGradient colors={gradients.soft} style={styles.fill} />;

  const handleNext = () => {
    if (isLast) {
      leaveOnboarding('/register');
      return;
    }
    const nextIndex = activeIndex + 1;
    listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
    setActiveIndex(nextIndex);
  };

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setActiveIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  return (
    <LinearGradient colors={gradients.soft} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <FadeIn style={styles.header}>
          <BrandMark size="lg" />
          <AppText variant="heading" tone="secondary">
            {BRAND.slogan}
          </AppText>
        </FadeIn>

        <FadeIn index={1} style={styles.fill}>
          <FlatList
            ref={listRef}
            data={ONBOARDING_STEPS}
            keyExtractor={(step) => step.key}
            renderItem={({ item }) => <OnboardingSlide step={item} width={width} />}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleScrollEnd}
            getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
            contentContainerStyle={styles.pager}
          />
        </FadeIn>

        <View style={styles.footer}>
          <PagerDots count={ONBOARDING_STEPS.length} activeIndex={activeIndex} />
          <Button
            label={isLast ? 'Get started' : 'Continue'}
            icon="arrow-forward"
            onPress={handleNext}
            fullWidth
          />
          <Button
            label="I already have an account"
            variant="ghost"
            onPress={() => leaveOnboarding('/login')}
            fullWidth
          />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.xxl,
    gap: spacing.sm,
  },
  pager: { alignItems: 'center' },
  footer: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
});
