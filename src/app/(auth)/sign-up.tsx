import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InputField } from '@/components/ui/InputField';
import { PasswordField } from '@/components/ui/PasswordField';
import { PageHeader } from '@/components/ui/PageHeader';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { useAuth } from '@/services/auth';
import { authErrorMessage } from '@/services/authErrors';
import { Radius, Spacing, useAppTheme } from '@/theme';
import {
  validateDisplayName,
  validateEmail,
  validatePassword,
} from '@/validation';

export default function SignUpScreen() {
  const { colors } = useAppTheme();
  const { signUp, configured } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setError('');
    if (!configured) {
      setError('Firebase is not configured. Add your Firebase keys to .env, then restart the app.');
      return;
    }
    const nameCheck = validateDisplayName(name);
    if (!nameCheck.ok) return setError(nameCheck.message);
    const emailCheck = validateEmail(email);
    if (!emailCheck.ok) return setError(emailCheck.message);
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.ok) return setError(passwordCheck.message);
    if (password !== confirm) return setError('The two passwords do not match.');

    setBusy(true);
    try {
      await signUp(name, email, password);
      router.replace('/');
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen tabInset={false} edges={['top', 'bottom', 'left', 'right']}>
      <PageHeader title="Create account" subtitle="Start your StudyMate workspace" />

      <Card style={styles.card}>
        <InputField
          label="Full name"
          value={name}
          onChangeText={setName}
          placeholder="Your name"
          autoComplete="name"
          textContentType="name"
        />
        <InputField
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@university.edu"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
        />
        <PasswordField label="Password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" />
        <PasswordField label="Confirm password" value={confirm} onChangeText={setConfirm} placeholder="Repeat your password" />

        {!configured ? (
          <View style={[styles.notice, { backgroundColor: colors.primarySoft }]}>
            <AnimatedIcon name="information-circle-outline" size={18} color={colors.primary} />
            <AppText variant="caption" color={colors.textSecondary} style={styles.flex}>
              Firebase is not configured. Add your Firebase keys to .env before you create an account.
            </AppText>
          </View>
        ) : null}

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
            <AnimatedIcon name="alert-circle-outline" size={18} color={colors.danger} />
            <AppText variant="caption" color={colors.danger} style={styles.flex}>
              {error}
            </AppText>
          </View>
        ) : null}

        <Button title="Create account" onPress={onSubmit} loading={busy} icon="person-add-outline" />
      </Card>

      <View style={styles.footer}>
        <AppText variant="body" color={colors.textSecondary} align="center">
          Already have an account?
        </AppText>
        <PressableScale
          onPress={() => router.replace('/sign-in')}
          accessibilityRole="button"
          accessibilityLabel="Sign in"
          scaleTo={0.96}
          style={styles.link}>
          <AppText variant="subtitle" color={colors.primary} weight="700">
            Sign in
          </AppText>
        </PressableScale>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.sm,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.sm,
  },
  flex: {
    flex: 1,
  },
  footer: {
    marginTop: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  link: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
});
