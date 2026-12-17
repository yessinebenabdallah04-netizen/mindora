import type { IconName } from '@/components/ui';

export type OnboardingStep = {
  key: string;
  icon: IconName;
  title: string;
  description: string;
};

export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  {
    key: 'understand',
    icon: 'sparkles-outline',
    title: 'Understand your mind',
    description: 'Short, science-informed assessments help you see how you think, focus and feel at work.',
  },
  {
    key: 'track',
    icon: 'trending-up-outline',
    title: 'Follow your progress',
    description: 'Watch your wellbeing evolve over time and notice what helps you perform at your best.',
  },
  {
    key: 'guide',
    icon: 'chatbubble-ellipses-outline',
    title: 'Get gentle guidance',
    description: 'An AI assistant will turn your results into practical, everyday suggestions.',
  },
];
