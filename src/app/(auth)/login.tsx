import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { AuthScreen } from '@/components/auth/AuthScreen';
import { AppText, Banner, Button, TextField } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { NOT_CONFIGURED_MESSAGE } from '@/features/auth/errors';
import { hasErrors, validateLogin, type FieldErrors, type LoginFields } from '@/features/auth/validation';
import { spacing } from '@/theme';

export default function LoginScreen() {
  const { signIn, notice, clearNotice, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors<LoginFields>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);

  const submit = async () => {
    const nextErrors = validateLogin({ email, password });
    setErrors(nextErrors);
    setFormError(null);
    if (hasErrors(nextErrors)) return;

    setSubmitting(true);
    const result = await signIn(email, password);
    // On success the navigator switches to Home by itself; this screen unmounts.
    if (result.error !== null) {
      setFormError(result.error);
      setSubmitting(false);
    }
  };

  return (
    <AuthScreen
      title="Welcome back"
      subtitle="Sign in to continue your cognitive wellness journey."
      footer={
        <View style={styles.footerRow}>
          <AppText tone="secondary">New to MINDORA?</AppText>
          <Button label="Create an account" variant="ghost" onPress={() => router.push('/register')} />
        </View>
      }
    >
      {!isConfigured ? <Banner tone="warning" message={NOT_CONFIGURED_MESSAGE} /> : null}
      {notice ? <Banner tone="info" message={notice} /> : null}
      {formError ? <Banner tone="error" message={formError} /> : null}

      <TextField
        label="Email"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          if (notice) clearNotice();
        }}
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
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secure
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
      />

      <View style={styles.forgot}>
        <Button label="Forgot password?" variant="ghost" onPress={() => router.push('/forgot-password')} />
      </View>

      <Button label="Sign in" icon="arrow-forward" onPress={() => void submit()} loading={submitting} fullWidth />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  forgot: { alignItems: 'flex-end', marginTop: -spacing.xs },
  footerRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' },
});
