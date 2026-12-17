import { AssessmentCard } from '@/components/tests/AssessmentCard';
import { FadeIn, Screen } from '@/components/ui';
import { ASSESSMENTS } from '@/constants/tests';

export default function TestsScreen() {
  return (
    <Screen
      title="Tests"
      subtitle="Short assessments to understand how you think, focus and feel at work."
    >
      {ASSESSMENTS.map((assessment, index) => (
        <FadeIn key={assessment.id} index={index}>
          <AssessmentCard assessment={assessment} />
        </FadeIn>
      ))}
    </Screen>
  );
}
