import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { AuthScreen } from '@/components/auth/AuthScreen';
import { AppText, Banner, Button, Card, IconBadge, TextField } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { NOT_CONFIGURED_MESSAGE } from '@/features/auth/errors';
import {
  hasErrors,
  normalizeEmail,
  PASSWORD_MIN_LENGTH,
  validateRegistration,
  type FieldErrors,
  type RegisterFields,
  type RegisterValues,
} from '@/features/auth/validation';
import { spacing } from '@/theme';

const EMPTY: RegisterValues = { firstName: '', lastName: '', email: '', password: '', confirmPassword: '' };

export default function RegisterScreen() {
  const { signUp, isConfigured } = useAuth();
  const [values, setValues] = useState<RegisterValues>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<RegisterFields>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const lastNameRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const update = (field: RegisterFields) => (text: string) => {
    setValues((current) => ({ ...current, [field]: text }));
    // Clear a field's error as soon as the user edits it.
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async () => {
    const nextErrors = validateRegistration(values);
    setErrors(nextErrors);
    setFormError(null);
    if (hasErrors(nextErrors)) return;

    setSubmitting(true);
    const result = await signUp(values);
    if (result.error !== null) {
      setFormError(result.error);
      setSubmitting(false);
      return;
    }
    // Without email confirmation a session is created and the navigator opens Home on its own.
    if (result.needsEmailConfirmation) {
      setSentTo(normalizeEmail(values.email));
      setSubmitting(false);
    }
  };

  if (sentTo) {
    return (
      <AuthScreen title="Check your inbox" subtitle="One last step to activate your account.">
        <Card style={styles.confirm}>
          <IconBadge name="mail-unread-outline" />
          <AppText>
            If <AppText variant="bodyStrong">{sentTo}</AppText> can be used for a new account, we sent a
            confirmation link to it. Open it on this device to finish signing up.
          </AppText>
          <AppText variant="caption" tone="secondary">
            No email after a few minutes? Check your spam folder, or sign in if you already have an account.
          </AppText>
        </Card>
        <Button label="Go to sign in" icon="arrow-forward" onPress={() => router.replace('/login')} fullWidth />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Create your account"
      subtitle="A few details to personalise your MINDORA space."
      showBack
      footer={
        <View style={styles.footerRow}>
          <AppText tone="secondary">Already have an account?</AppText>
          <Button label="Sign in" variant="ghost" onPress={() => router.replace('/login')} />
        </View>
      }
    >
      {!isConfigured ? <Banner tone="warning" message={NOT_CONFIGURED_MESSAGE} /> : null}
      {formError ? <Banner tone="error" message={formError} /> : null}

      <View style={styles.nameRow}>
        <View style={styles.nameField}>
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
        </View>
        <View style={styles.nameField}>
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
        </View>
      </View>
      <TextField
        ref={emailRef}
        label="Email"
        value={values.email}
        onChangeText={update('email')}
        error={errors.email}
        placeholder="name@company.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={passwordRef}
        label="Password"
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
        label="Confirm password"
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

      <Button
        label="Create account"
        icon="arrow-forward"
        onPress={() => void submit()}
        loading={submitting}
        fullWidth
      />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  nameField: { flexGrow: 1, flexBasis: 160 },
  confirm: { gap: spacing.md },
  footerRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' },
});
