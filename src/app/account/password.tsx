import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, type TextInputInstance } from 'react-native';

import { BackButton, Banner, Button, Card, Screen, TextField } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  hasErrors,
  PASSWORD_MIN_LENGTH,
  validatePasswordChange,
  type ChangePasswordFields,
  type FieldErrors,
} from '@/features/auth/validation';
import { spacing } from '@/theme';

type Values = Record<ChangePasswordFields, string>;
const EMPTY: Values = { currentPassword: '', password: '', confirmPassword: '' };

export default function ChangePasswordScreen() {
  const { changePassword } = useAuth();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<ChangePasswordFields>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const newRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const update = (field: ChangePasswordFields) => (text: string) => {
    setValues((current) => ({ ...current, [field]: text }));
    setSuccess(false);
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async () => {
    const nextErrors = validatePasswordChange(values);
    setErrors(nextErrors);
    setFormError(null);
    setSuccess(false);
    if (hasErrors(nextErrors)) return;

    setSaving(true);
    const result = await changePassword(values.currentPassword, values.password);
    setSaving(false);
    if (result.error !== null) {
      setFormError(result.error);
      return;
    }
    setValues(EMPTY);
    setSuccess(true);
  };

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        title="Password"
        subtitle="Confirm your current password, then choose a new one."
        leading={<BackButton label="Profile" />}
      >
        {formError ? <Banner tone="error" message={formError} /> : null}
        {success ? <Banner tone="success" message="Your password was updated." /> : null}
        <Card style={styles.form}>
          <TextField
            label="Current password"
            value={values.currentPassword}
            onChangeText={update('currentPassword')}
            error={errors.currentPassword}
            secure
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="next"
            onSubmitEditing={() => newRef.current?.focus()}
            submitBehavior="submit"
          />
          <TextField
            ref={newRef}
            label="New password"
            value={values.password}
            onChangeText={update('password')}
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
            value={values.confirmPassword}
            onChangeText={update('confirmPassword')}
            error={errors.confirmPassword}
            secure
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
          />
        </Card>
        <Button label="Update password" icon="lock-closed-outline" onPress={() => void submit()} loading={saving} fullWidth />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  form: { gap: spacing.md },
});
