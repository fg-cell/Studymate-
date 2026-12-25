import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { GoogleG } from '@/components/ui/GoogleG';
import { InputField } from '@/components/ui/InputField';
import { PasswordField } from '@/components/ui/PasswordField';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { demoEnabled, GOOGLE_CREDENTIALS_URL } from '@/config/env';
import { useAuth } from '@/services/auth';
import { authErrorMessage } from '@/services/authErrors';
import { googleIdTokenFromResponse, useGoogleAuth } from '@/services/googleAuth';
import { Radius, Spacing, useAppTheme } from '@/theme';
import { validateEmail, validatePassword } from '@/validation';

export default function SignInScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { signIn, resetPassword, signInWithGoogleIdToken, configured } = useAuth();
  const { configured: googleConfigured, request: googleRequest, promptAsync } = useGoogleAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  const onSubmit = async () => {
    setError('');
    if (!configured) {
      setError('Firebase is not configured. Add your Firebase keys to .env, then restart the app.');
      return;
    }
    const emailCheck = validateEmail(email);
    if (!emailCheck.ok) {
      setError(emailCheck.message);
      return;
    }
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.ok) {
      setError(passwordCheck.message);
      return;
    }
    setBusy(true);
    try {
      await signIn(email, password);
      router.replace('/');
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const onGoogle = async () => {
    setError('');
    if (!configured) {
      setError('Firebase is not configured. Add your Firebase keys to .env first.');
      return;
    }
    if (!googleConfigured) {
      setError('Google sign-in needs OAuth client IDs. Add them to .env, then restart the app.');
      return;
    }
    if (!googleRequest) {
      setError('Google sign-in is still loading. Try again in a moment.');
      return;
    }
    setGoogleBusy(true);
    try {
      const result = await promptAsync();
      if (!result || result.type === 'cancel' || result.type === 'dismiss' || result.type === 'locked') {
        setGoogleBusy(false);
        return;
      }
      if (result.type !== 'success') {
        setError('Google sign-in failed. Try again.');
        setGoogleBusy(false);
        return;
      }
      const idToken = googleIdTokenFromResponse(result);
      if (!idToken) {
        setError('Google sign-in did not return an ID token.');
        setGoogleBusy(false);
        return;
      }
      await signInWithGoogleIdToken(idToken);
      router.replace('/');
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  const onForgotPassword = async () => {
    setError('');
    const check = validateEmail(email);
    if (!check.ok) {
      setError('Enter your email above first, then tap Forgot password.');
      return;
    }
    try {
      await resetPassword(email);
      toast.show('Password reset email sent. Check your inbox.', 'success');
    } catch (err) {
      setError(authErrorMessage(err));
    }
  };

  return (
    <Screen tabInset={false} edges={['top', 'bottom', 'left', 'right']} contentStyle={styles.content}>
      <View style={styles.brand}>
        <View style={[styles.logo, { backgroundColor: colors.primary }]}>
          <AnimatedIcon name="school" size={34} color={colors.onPrimary} motion="float" />
        </View>
        <AppText variant="display" align="center">
          StudyMate
        </AppText>
        <AppText variant="body" color={colors.textSecondary} align="center">
          Capture, store and study your course material, with AI by your side.
        </AppText>
      </View>

      <Card style={styles.card}>
        <AppText variant="heading">Welcome back</AppText>

        {!configured ? (
          <View style={[styles.notice, { backgroundColor: colors.primarySoft }]}>
            <AnimatedIcon name="information-circle-outline" size={18} color={colors.primary} />
            <AppText variant="caption" color={colors.textSecondary} style={styles.flex}>
              Firebase is not configured. Copy .env.example to .env, add your Firebase keys, then restart the app.
            </AppText>
          </View>
        ) : null}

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
        <PasswordField label="Password" value={password} onChangeText={setPassword} placeholder="Your password" />

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
            <AnimatedIcon name="alert-circle-outline" size={18} color={colors.danger} />
            <AppText variant="caption" color={colors.danger} style={styles.flex}>
              {error}
            </AppText>
          </View>
        ) : null}

        <Button title="Sign in" onPress={onSubmit} loading={busy} icon="log-in-outline" />

        <PressableScale
          onPress={onForgotPassword}
          accessibilityRole="button"
          accessibilityLabel="Forgot password"
          scaleTo={0.96}
          style={styles.textLink}>
          <AppText variant="label" color={colors.primary}>
            Forgot password?
          </AppText>
        </PressableScale>

        <View style={styles.dividerRow}>
          <View style={[styles.line, { backgroundColor: colors.border }]} />
          <AppText variant="caption" color={colors.textMuted}>
            or
          </AppText>
          <View style={[styles.line, { backgroundColor: colors.border }]} />
        </View>

        <PressableScale
          onPress={onGoogle}
          disabled={googleBusy}
          accessibilityRole="button"
          accessibilityLabel="Continue with Google"
          scaleTo={0.97}
          tilt={-0.4}
          style={[
            styles.googleButton,
            { backgroundColor: colors.surface, borderColor: colors.border, opacity: googleBusy ? 0.6 : 1 },
          ]}>
          <GoogleG size={20} />
          <AppText variant="subtitle" weight="700">
            {googleBusy ? 'Opening Google…' : 'Continue with Google'}
          </AppText>
        </PressableScale>

        <PressableScale
          onPress={() => Linking.openURL(GOOGLE_CREDENTIALS_URL).catch(() => undefined)}
          accessibilityRole="link"
          accessibilityLabel="Open Google Cloud credentials page"
          scaleTo={0.97}
          style={styles.setupLink}>
          <AnimatedIcon name="open-outline" size={14} color={colors.primary} />
          <AppText variant="caption" color={colors.primary}>
            Create a Google OAuth client (Google Cloud credentials)
          </AppText>
        </PressableScale>
      </Card>

      <View style={styles.footer}>
        <AppText variant="body" color={colors.textSecondary} align="center">
          New to StudyMate?
        </AppText>
        <Button title="Create an account" variant="secondary" onPress={() => router.push('/sign-up')} />

        {demoEnabled ? (
          <Button
            title="Preview the templates without an account"
            variant="ghost"
            icon="eye-outline"
            onPress={() => router.push('/demo')}
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: 'center',
    gap: Spacing.xl,
    paddingVertical: Spacing.xxl,
  },
  brand: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  logo: {
    width: 76,
    height: 76,
    borderRadius: Radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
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
  textLink: {
    alignSelf: 'flex-end',
    paddingVertical: Spacing.xs,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: 52,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.lg,
  },
  setupLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
  },
  footer: {
    gap: Spacing.sm,
  },
});
