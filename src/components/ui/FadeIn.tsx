import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Platform, type StyleProp, type ViewStyle } from 'react-native';

import { motion } from '@/theme';

type FadeInProps = {
  children: ReactNode;
  /** Position in a list; each step delays the entrance slightly. */
  index?: number;
  style?: StyleProp<ViewStyle>;
};

/** Lightweight entrance animation (opacity + small rise). Skipped when Reduce Motion is on. */
export function FadeIn({ children, index = 0, style }: FadeInProps) {
  // Lazily created once; state (not a ref) so reading it during render is allowed.
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    // Start right away so content never waits on the async accessibility query.
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.base,
      delay: index * motion.stagger,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduceMotion) => {
        if (!reduceMotion) return;
        animation.stop();
        progress.setValue(1);
      })
      .catch(() => undefined);
    return () => animation.stop();
  }, [index, progress]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [motion.enterOffset, 0],
  });

  return (
    <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}
