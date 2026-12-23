import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LockCard, PLUS_BENEFITS } from '@/components/ui/LockCard';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { isFirebaseConfigured } from '@/config/env';
import { useAuth } from '@/services/auth';
import { createStripeCheckout, isExpoGo, presentSuperwallPaywall, superwallKeyForPlatform } from '@/services/payments';
import { useSubscription } from '@/services/subscription';
import { Radius, Spacing, useAppTheme } from '@/theme';

export default function SubscriptionScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { user } = useAuth();
  const { state, isPlus, toggleDevFlag, refresh } = useSubscription();
  const uid = user?.uid ?? null;

  const [stripeBusy, setStripeBusy] = useState(false);
  const [stripeError, setStripeError] = useState('');
  const [stripeNote, setStripeNote] = useState('');
  const [superwallBusy, setSuperwallBusy] = useState(false);
  const [superwallNote, setSuperwallNote] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const superwallKey = superwallKeyForPlatform();
  const superwallUsable = Boolean(superwallKey) && !isExpoGo();

  const onStripeCheckout = async () => {
    setStripeError('');
    setStripeNote('');
    setStripeBusy(true);
    try {
      const url = await createStripeCheckout();
      setStripeNote('Complete the payment in the browser, then come back and refresh your subscription.');
      await WebBrowser.openBrowserAsync(url);
    } catch (error) {
      setStripeError(error instanceof Error ? error.message : 'Could not start checkout.');
    } finally {
      setStripeBusy(false);
    }
  };

  const onSuperwall = async () => {
    setSuperwallNote('');
    setSuperwallBusy(true);
    try {
      const result = await presentSuperwallPaywall(uid);
      if (result.presented) {
        setSuperwallNote('Complete your purchase in the paywall, then refresh your subscription.');
      } else if (result.reason === 'expo-go') {
        setSuperwallNote('Superwall needs a development build. Expo Go uses the local test paywall.');
      } else if (result.reason === 'no-key') {
        setSuperwallNote('No Superwall key is configured. Use the local test paywall below.');
      } else {
        setSuperwallNote(result.reason || 'Superwall could not open. Use the local test paywall below.');
      }
    } finally {
      setSuperwallBusy(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
    toast.show('Subscription status refreshed.', 'info');
  };

  return (
    <Screen tabInset={false}>
      <PageHeader title="StudyMate Plus" subtitle="Unlock AI study tools and cloud sync" />

      <Card tone="gold" style={styles.hero}>
        <View style={[styles.heroIcon, { backgroundColor: colors.goldStrong }]}>
          <AnimatedIcon name="diamond" size={28} color="#1B1405" motion="breathe" />
        </View>
        <AppText variant="title" align="center" color={colors.gold}>
          StudyMate Plus
        </AppText>
        <AppText variant="body" align="center" color={colors.textSecondary}>
          One plan for AI study sets, generated study files, advanced practice and cloud sync.
        </AppText>
        <View style={styles.benefits}>
          {PLUS_BENEFITS.map((benefit) => (
            <View key={benefit} style={styles.benefitRow}>
              <AnimatedIcon name="checkmark-circle" size={18} color={colors.goldStrong} />
              <AppText variant="body" style={styles.flex}>
                {benefit}
              </AppText>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.statusCard}>
        <View style={styles.rowBetween}>
          <View style={styles.flex}>
            <AppText variant="subtitle">Current plan</AppText>
            <AppText variant="body" color={isPlus ? colors.gold : colors.textSecondary}>
              {subscriptionPlanLabel(isPlus, state.plan, state.loading)}
            </AppText>
          </View>
          <AnimatedIcon name={isPlus ? 'shield-checkmark' : 'shield-outline'} size={24} color={isPlus ? colors.gold : colors.textMuted} />
        </View>
        {isPlus ? (
          <>
            <AppText variant="body" color={colors.textSecondary}>
              Plus is active on your account. AI tools and cloud features are unlocked on every device you sign in to.
            </AppText>
            <Button title="Refresh subscription" icon="refresh-outline" variant="secondary" loading={refreshing} onPress={onRefresh} />
          </>
        ) : !uid ? (
          <>
            <AppText variant="body" color={colors.textSecondary}>
              Sign in to start a subscription. Plus is tied to your account, not this device.
            </AppText>
            <Button title="Sign in" icon="log-in-outline" onPress={() => router.replace('/sign-in')} />
          </>
        ) : (
          <AppText variant="caption" color={colors.textMuted}>
            Plus unlocks only after the server confirms an active subscription.
          </AppText>
        )}
      </Card>

      {!isPlus && uid ? (
        <>
          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <AnimatedIcon name="card-outline" size={20} color={colors.primary} />
              <AppText variant="heading">Pay with Stripe</AppText>
            </View>
            <AppText variant="body" color={colors.textSecondary}>
              Opens a secure Stripe checkout page in your browser. Use Stripe test card 4242 4242 4242 4242 with any
              future expiry date and any CVC.
            </AppText>
            {!isFirebaseConfigured ? (
              <AppText variant="caption" color={colors.danger}>
                Firebase is not configured. Add your Firebase keys to .env to use checkout.
              </AppText>
            ) : null}
            {stripeError ? (
              <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
                <AnimatedIcon name="alert-circle-outline" size={18} color={colors.danger} />
                <AppText variant="caption" color={colors.danger} style={styles.flex}>
                  {stripeError}
                </AppText>
              </View>
            ) : null}
            {stripeNote ? (
              <AppText variant="caption" color={colors.primary}>
                {stripeNote}
              </AppText>
            ) : null}
            <Button
              title={stripeBusy ? 'Opening checkout…' : 'Continue to Stripe checkout'}
              icon="open-outline"
              loading={stripeBusy}
              disabled={!isFirebaseConfigured}
              onPress={onStripeCheckout}
            />
            <Button
              title="I have paid — refresh subscription"
              icon="refresh-outline"
              variant="secondary"
              loading={refreshing}
              onPress={onRefresh}
            />
          </Card>

          {superwallUsable ? (
            <Card style={styles.card}>
              <View style={styles.cardHeader}>
                <AnimatedIcon name="phone-portrait-outline" size={20} color={colors.gold} />
                <AppText variant="heading">Mobile store purchase</AppText>
              </View>
              <AppText variant="body" color={colors.textSecondary}>
                Pay through the store paywall. Your purchase is confirmed on the server before Plus unlocks.
              </AppText>
              {superwallNote ? (
                <AppText variant="caption" color={colors.primary}>
                  {superwallNote}
                </AppText>
              ) : null}
              <Button
                title={superwallBusy ? 'Opening paywall…' : 'Open Superwall paywall'}
                icon="diamond-outline"
                variant="gold"
                loading={superwallBusy}
                onPress={onSuperwall}
              />
            </Card>
          ) : (
            <Card style={styles.card}>
              <View style={styles.cardHeader}>
                <AnimatedIcon name="flask-outline" size={20} color={colors.gold} />
                <AppText variant="heading">Local test paywall</AppText>
              </View>
              <AppText variant="body" color={colors.textSecondary}>
                {superwallKey
                  ? 'Superwall needs a development build, so this local test paywall is shown instead.'
                  : 'No Superwall key is configured, so this local test paywall is shown instead.'}{' '}
                Its button toggles a local developer flag that persists across restarts. It does not unlock Plus.
              </AppText>
              <Button
                title={state.devFlag ? 'Test flag is ON — turn it off' : 'Turn on test flag'}
                icon="flask-outline"
                variant="secondary"
                onPress={() => {
                  toggleDevFlag()
                    .then(() => toast.show('Local test flag updated. Plus stays locked.', 'info'))
                    .catch(() => toast.show('Could not update the local test flag.', 'error'));
                }}
              />
              <AppText variant="caption" color={colors.textMuted}>
                Test flag: {state.devFlag ? 'ON' : 'OFF'} · Plus stays locked until a real payment is verified.
              </AppText>
            </Card>
          )}

          <Card tone="gold" style={styles.card}>
            <AppText variant="subtitle" color={colors.gold}>
              How unlocking works
            </AppText>
            <AppText variant="body" color={colors.textSecondary}>
              After a successful payment, the payment webhook sets your subscription document to active. StudyMate
              then reads that document and unlocks Plus screens. If payment keys or Cloud Functions are missing, Plus
              stays locked.
            </AppText>
          </Card>
        </>
      ) : null}

      {!isPlus ? <LockCard message="Upgrade above, or return to the AI tools after your payment is verified." /> : null}

      <View style={styles.footerSpace} />
    </Screen>
  );
}

function subscriptionPlanLabel(isPlus: boolean, plan: string, loading: boolean): string {
  if (isPlus) return 'Plus';
  if (loading) return 'Checking…';
  return plan === 'Plus' ? 'Plus' : 'Free';
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefits: {
    alignSelf: 'stretch',
    gap: Spacing.sm,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  statusCard: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  card: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.sm,
  },
  footerSpace: {
    height: Spacing.xxl,
  },
});
