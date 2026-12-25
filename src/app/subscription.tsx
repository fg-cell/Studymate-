import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LockCard, PLUS_BENEFITS } from '@/components/ui/LockCard';
import { PageHeader } from '@/components/ui/PageHeader';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { isConvexConfigured } from '@/config/env';
import { useAuth } from '@/services/auth';
import {
  createPaystackCheckout,
  getPaystackQuote,
  verifyPaystackPayment,
  type BillingCurrency,
  type BillingPlan,
  type PaystackQuote,
} from '@/services/payments';
import { useSubscription } from '@/services/subscription';
import { Radius, Spacing, useAppTheme } from '@/theme';

const PLAN_PRICES_USD: Record<BillingPlan, number> = { monthly: 4, yearly: 40 };

export default function SubscriptionScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { user } = useAuth();
  const { state, isPlus, refresh } = useSubscription();
  const uid = user?.uid ?? null;

  const [planChoice, setPlanChoice] = useState<BillingPlan>('monthly');
  const [currency, setCurrency] = useState<BillingCurrency>('USD');
  const [quote, setQuote] = useState<PaystackQuote | null>(null);
  const [quoteError, setQuoteError] = useState('');
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState('');
  const [payNote, setPayNote] = useState('');
  const [lastReference, setLastReference] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let active = true;
    getPaystackQuote()
      .then((next) => {
        if (active) setQuote(next);
      })
      .catch((error) => {
        if (active) {
          setQuoteError(error instanceof Error ? error.message : 'Could not load the Naira price.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const checkPayment = useCallback(
    async (reference: string): Promise<boolean> => {
      if (reference) {
        try {
          const result = await verifyPaystackPayment(reference);
          if (result.active) {
            await refresh();
            return true;
          }
        } catch {
          // Fall back to a plain subscription refresh below.
        }
      }
      await refresh();
      return false;
    },
    [refresh]
  );

  const onPay = async () => {
    setPayError('');
    setPayNote('');
    setPayBusy(true);
    try {
      const checkout = await createPaystackCheckout(planChoice, currency);
      setLastReference(checkout.reference);
      setPayNote('Complete the payment in Paystack, then return here.');
      await WebBrowser.openBrowserAsync(checkout.url);
      const confirmed = await checkPayment(checkout.reference);
      if (confirmed) {
        toast.show('Payment confirmed. StudyMate Plus is active.', 'success');
        setPayNote('');
      } else {
        setPayNote('We have not seen the payment yet. If you paid, wait a moment and tap "I have paid — refresh subscription".');
      }
    } catch (error) {
      setPayError(error instanceof Error ? error.message : 'Could not start Paystack checkout.');
    } finally {
      setPayBusy(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setPayError('');
    try {
      const confirmed = await checkPayment(lastReference);
      if (confirmed) {
        toast.show('Payment confirmed. StudyMate Plus is active.', 'success');
        setPayNote('');
      } else {
        toast.show('Subscription status refreshed.', 'info');
      }
    } finally {
      setRefreshing(false);
    }
  };

  const selectedPrice = quote ? quote.plans[planChoice] : null;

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
          <AnimatedIcon
            name={isPlus ? 'shield-checkmark' : 'shield-outline'}
            size={24}
            color={isPlus ? colors.gold : colors.textMuted}
          />
        </View>
        {isPlus ? (
          <>
            <AppText variant="body" color={colors.textSecondary}>
              Plus is active on your account. AI tools and cloud features are unlocked on every device you sign in
              to.
            </AppText>
            <Button
              title="Refresh subscription"
              icon="refresh-outline"
              variant="secondary"
              loading={refreshing}
              onPress={onRefresh}
            />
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
              <AppText variant="heading">Choose your plan</AppText>
            </View>
            <AppText variant="body" color={colors.textSecondary}>
              Pay with Paystack in US dollars or Nigerian naira. Your subscription renews automatically and you can
              cancel it from Paystack.
            </AppText>

            <View style={styles.planRow}>
              {(['monthly', 'yearly'] as const).map((option) => {
                const selected = planChoice === option;
                return (
                  <PressableScale
                    key={option}
                    onPress={() => setPlanChoice(option)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={option === 'monthly' ? 'Monthly plan' : 'Yearly plan'}
                    scaleTo={0.97}
                    style={[
                      styles.planCard,
                      {
                        backgroundColor: selected ? colors.primarySoft : colors.surfaceSoft,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}>
                    <View style={styles.planTop}>
                      <AnimatedIcon
                        name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                        size={20}
                        color={selected ? colors.primary : colors.textMuted}
                      />
                      {option === 'yearly' ? (
                        <View style={[styles.saveBadge, { backgroundColor: colors.goldSoft }]}>
                          <AppText variant="caption" color={colors.gold} weight="700">
                            Save 17%
                          </AppText>
                        </View>
                      ) : null}
                    </View>
                    <AppText variant="subtitle" weight="700">
                      {option === 'monthly' ? 'Monthly' : 'Yearly'}
                    </AppText>
                    <AppText variant="title" weight="800">
                      {currency === 'USD'
                        ? formatUsd(quote ? quote.plans[option].usd : PLAN_PRICES_USD[option] * 100)
                        : quote
                          ? formatNaira(quote.plans[option].ngn)
                          : '…'}
                    </AppText>
                    <AppText variant="caption" color={colors.textSecondary}>
                      {option === 'monthly' ? 'per month' : 'per year'}
                    </AppText>
                    {currency === 'USD' && quote ? (
                      <AppText variant="caption" color={colors.textMuted}>
                        ≈ {formatNaira(quote.plans[option].ngn)}
                      </AppText>
                    ) : null}
                  </PressableScale>
                );
              })}
            </View>

            <View style={styles.currencyRow}>
              {(['USD', 'NGN'] as const).map((option) => {
                const selected = currency === option;
                return (
                  <PressableScale
                    key={option}
                    onPress={() => setCurrency(option)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={option === 'USD' ? 'Pay in US dollars' : 'Pay in Nigerian naira'}
                    scaleTo={0.97}
                    style={[
                      styles.currencyChip,
                      {
                        backgroundColor: selected ? colors.primary : colors.surfaceSoft,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}>
                    <AppText variant="label" weight="700" color={selected ? colors.onPrimary : colors.text}>
                      {option === 'USD' ? 'Pay in USD ($)' : 'Pay in Naira (₦)'}
                    </AppText>
                  </PressableScale>
                );
              })}
            </View>

            {quote ? (
              <AppText variant="caption" color={colors.textMuted}>
                {currency === 'NGN'
                  ? `Naira price uses $1 ≈ ${formatNaira(Math.round(quote.ngnRate * 100))} (${
                      quote.ngnRateSource === 'live'
                        ? 'live rate'
                        : quote.ngnRateSource === 'fixed'
                          ? 'set rate'
                          : 'estimated rate'
                    }).`
                  : `Naira estimate uses $1 ≈ ${formatNaira(Math.round(quote.ngnRate * 100))}.`}
              </AppText>
            ) : quoteError && currency === 'NGN' ? (
              <AppText variant="caption" color={colors.danger}>
                {quoteError}
              </AppText>
            ) : currency === 'NGN' ? (
              <AppText variant="caption" color={colors.textMuted}>
                Checking the Naira exchange rate…
              </AppText>
            ) : null}

            {!isConvexConfigured ? (
              <AppText variant="caption" color={colors.danger}>
                Cloud backend is not configured. Add EXPO_PUBLIC_CONVEX_URL to .env to use checkout.
              </AppText>
            ) : null}
            {payError ? (
              <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
                <AnimatedIcon name="alert-circle-outline" size={18} color={colors.danger} />
                <AppText variant="caption" color={colors.danger} style={styles.flex}>
                  {payError}
                </AppText>
              </View>
            ) : null}
            {payNote ? (
              <AppText variant="caption" color={colors.primary}>
                {payNote}
              </AppText>
            ) : null}

            <Button
              title={`Pay ${planPriceLabel(currency, planChoice, quote)} with Paystack`}
              icon="open-outline"
              loading={payBusy}
              disabled={!isConvexConfigured || (currency === 'NGN' && !selectedPrice)}
              onPress={onPay}
            />
            <Button
              title="I have paid — refresh subscription"
              icon="refresh-outline"
              variant="secondary"
              loading={refreshing}
              onPress={onRefresh}
            />
          </Card>

          <Card tone="gold" style={styles.card}>
            <AppText variant="subtitle" color={colors.gold}>
              How unlocking works
            </AppText>
            <AppText variant="body" color={colors.textSecondary}>
              After a successful payment, Paystack confirms it on the server and your subscription becomes active.
              StudyMate then unlocks Plus on every device you sign in to. If payment keys or the Convex backend are
              missing, Plus stays locked.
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

function formatUsd(amountCents: number): string {
  const dollars = amountCents / 100;
  return `$${Number.isInteger(dollars) ? dollars.toFixed(0) : dollars.toFixed(2)}`;
}

function formatNaira(amountKobo: number): string {
  const naira = Math.round(amountKobo / 100);
  return `₦${naira.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

function planPriceLabel(currency: BillingCurrency, plan: BillingPlan, quote: PaystackQuote | null): string {
  if (currency === 'USD') return formatUsd(quote ? quote.plans[plan].usd : PLAN_PRICES_USD[plan] * 100);
  return quote ? formatNaira(quote.plans[plan].ngn) : '…';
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
  planRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  planCard: {
    flex: 1,
    gap: Spacing.xs,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  planTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 24,
    marginBottom: Spacing.xs,
  },
  saveBadge: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  currencyRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  currencyChip: {
    flex: 1,
    minHeight: 42,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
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
