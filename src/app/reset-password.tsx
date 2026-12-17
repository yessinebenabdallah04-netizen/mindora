import { useRef, useState } from 'react';
import { type TextInputInstance } from 'react-native';

import { AuthScreen } from '@/components/auth/AuthScreen';
import { Banner, Button, TextField } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  hasErrors,
  PASSWORD_MIN_LENGTH,
  validatePasswordReset,
  type FieldErrors,
  type ResetPasswordFields,
} from '@/features/auth/validation';

/**
 * Reachable only after a valid recovery link created a temporary session (see the root layout).
 * Saving the new password ends recovery mode and the navigator opens Home.
 */
export default function ResetPasswordScreen() {
  const { finishPasswordRecovery, signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors<ResetPasswordFields>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const confirmRef = useRef<TextInputInstance>(null);

  const submit = async () => {
    const nextErrors = validatePasswordReset({ password, confirmPassword });
    setErrors(nextErrors);
    setFormError(null);
    if (hasErrors(nextErrors)) return;

    setSubmitting(true);
    const result = await finishPasswordRecovery(password);
    if (result.error !== null) {
      setFormError(result.error);
      setSubmitting(false);
    }
  };

  return (
    <AuthScreen title="Choose a new password" subtitle="Your link is verified. Set a new password for your account.">
      {formError ? <Banner tone="error" message={formError} /> : null}
      <TextField
        label="New password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        hint={`At least ${PASSWORD_MIN_LENGTH} characters, with upper and lower case letters and a number.`}
        secure
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={confirmRef}
        label="Confirm new password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        error={errors.confirmPassword}
        secure
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
      />
      <Button label="Save new password" icon="checkmark" onPress={() => void submit()} loading={submitting} fullWidth />
      <Button label="Cancel and sign out" variant="ghost" onPress={() => void signOut()} fullWidth />
    </AuthScreen>
  );
}
