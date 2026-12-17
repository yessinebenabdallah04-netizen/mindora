import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, type TextInputInstance } from 'react-native';

import { BackButton, Banner, Button, Card, Screen, TextField } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { hasErrors, validateProfile, type FieldErrors, type ProfileFields } from '@/features/auth/validation';
import { spacing } from '@/theme';

type Values = Record<ProfileFields, string>;

export default function EditProfileScreen() {
  const { profile, user, updateProfile } = useAuth();
  const [values, setValues] = useState<Values>(() => ({
    firstName: profile?.firstName ?? '',
    lastName: profile?.lastName ?? '',
    email: user?.email ?? '',
  }));
  const [errors, setErrors] = useState<FieldErrors<ProfileFields>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const lastNameRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);

  const update = (field: ProfileFields) => (text: string) => {
    setValues((current) => ({ ...current, [field]: text }));
    setSuccess(null);
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async () => {
    const nextErrors = validateProfile(values);
    setErrors(nextErrors);
    setFormError(null);
    setSuccess(null);
    if (hasErrors(nextErrors)) return;

    setSaving(true);
    const result = await updateProfile(values);
    setSaving(false);
    if (result.error !== null) {
      setFormError(result.error);
      return;
    }
    if (result.emailChangePending) {
      setSuccess(
        'Your details were saved. To change your email, open the confirmation link we sent. Until then you keep signing in with your current email.',
      );
      setValues((current) => ({ ...current, email: user?.email ?? current.email }));
      return;
    }
    router.back();
  };

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        title="Personal information"
        subtitle="Update how you appear in MINDORA."
        leading={<BackButton label="Profile" />}
      >
        {formError ? <Banner tone="error" message={formError} /> : null}
        {success ? <Banner tone="success" message={success} /> : null}
        <Card style={styles.form}>
          <TextField
            label="First name"
            value={values.firstName}
            onChangeText={update('firstName')}
            error={errors.firstName}
            autoCapitalize="words"
            autoComplete="given-name"
            textContentType="givenName"
            returnKeyType="next"
            onSubmitEditing={() => lastNameRef.current?.focus()}
            submitBehavior="submit"
          />
          <TextField
            ref={lastNameRef}
            label="Last name"
            value={values.lastName}
            onChangeText={update('lastName')}
            error={errors.lastName}
            autoCapitalize="words"
            autoComplete="family-name"
            textContentType="familyName"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
            submitBehavior="submit"
          />
          <TextField
            ref={emailRef}
            label="Email"
            value={values.email}
            onChangeText={update('email')}
            error={errors.email}
            hint="Changing it sends a confirmation link to the new address."
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="done"
            onSubmitEditing={() => void submit()}
          />
        </Card>
        <Button label="Save changes" icon="checkmark" onPress={() => void submit()} loading={saving} fullWidth />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  form: { gap: spacing.md },
});
