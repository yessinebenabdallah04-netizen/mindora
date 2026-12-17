import type { IconName } from '@/components/ui';

export type AssessmentDefinition = {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  durationMinutes: number;
};

/**
 * Planned assessment catalogue (product content, not results).
 * Questions, scoring and availability arrive in a later phase.
 */
export const ASSESSMENTS: readonly AssessmentDefinition[] = [
  {
    id: 'stress',
    title: 'Stress level',
    description: 'How pressure at work is affecting you right now.',
    icon: 'pulse-outline',
    durationMinutes: 4,
  },
  {
    id: 'focus',
    title: 'Focus & attention',
    description: 'Your ability to concentrate and manage distractions.',
    icon: 'eye-outline',
    durationMinutes: 5,
  },
  {
    id: 'burnout',
    title: 'Burnout risk',
    description: 'Early signs of exhaustion and disengagement.',
    icon: 'battery-half-outline',
    durationMinutes: 6,
  },
  {
    id: 'balance',
    title: 'Emotional balance',
    description: 'How you recognise and regulate emotions day to day.',
    icon: 'leaf-outline',
    durationMinutes: 5,
  },
];
