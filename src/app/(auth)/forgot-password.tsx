import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { AuthScreen } from '@/components/auth/AuthScreen';
import { AppText, Banner, Button, Card, IconBadge, TextField } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { NOT_CONFIGURED_MESSAGE } from '@/features/auth/errors';
import { normalizeEmail, validateEmail } from '@/features/auth/validation';
import { spacing } from '@/theme';

export default function ForgotPasswordScreen() {
  const { requestPasswordReset, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = async () => {
    const emailError = validateEmail(email);
    setError(emailError);
    setFormError(null);
    if (emailError) return;

    setSubmitting(true);
    const result = await requestPasswordReset(email);
    setSubmitting(false);
    if (result.error !== null) {
      setFormError(result.error);
      return;
    }
    setSentTo(normalizeEmail(email));
  };

  if (sentTo) {
    return (
      <AuthScreen title="Check your inbox" subtitle="We are helping you get back in." showBack>
        <Card style={styles.card}>
          <IconBadge name="key-outline" />
          <AppText>
            If an account exists for <AppText variant="bodyStrong">{sentTo}</AppText>, it will receive a link
            to choose a new password. For your security, open it on this device. The link expires soon and
            works once.
          </AppText>
        </Card>
        <Button label="Back to sign in" icon="arrow-forward" onPress={() => router.replace('/login')} fullWidth />
        <Button label="Send another link" variant="ghost" onPress={() => setSentTo(null)} fullWidth />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Forgot your password?"
      subtitle="Enter the email you signed up with and we will send you a secure reset link."
      showBack
    >
      {!isConfigured ? <Banner tone="warning" message={NOT_CONFIGURED_MESSAGE} /> : null}
      {formError ? <Banner tone="error" message={formError} /> : null}
      <TextField
        label="Email"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          if (error) setError(undefined);
        }}
        error={error}
        placeholder="name@company.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={() => void submit()}
      />
      <Button label="Send reset link" icon="mail-outline" onPress={() => void submit()} loading={submitting} fullWidth />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
});
