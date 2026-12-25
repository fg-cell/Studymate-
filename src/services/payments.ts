import { api } from '../../convex/_generated/api';

import { errorInfo, isNetworkMessage, requireConvex } from './convex';

export type BillingPlan = 'monthly' | 'yearly';
export type BillingCurrency = 'USD' | 'NGN';

/** Amounts are in Paystack subunits: cents for USD, kobo for NGN. */
export type PaystackQuote = {
  ngnRate: number;
  ngnRateSource: string;
  plans: Record<BillingPlan, { usd: number; ngn: number }>;
};

export type PaystackCheckout = { url: string; reference: string };

function paymentErrorMessage(error: unknown): string {
  const { code, message } = errorInfo(error);
  if (code === 'unauthenticated') return 'Sign in first to subscribe.';
  if (code === 'not-found') return 'Payments are not available yet.';
  if (code === 'permission-denied') return message || 'You cannot use this payment.';
  if (code === 'failed-precondition' || code === 'invalid-argument') {
    return message || 'Checkout is not ready yet.';
  }
  if (code === 'unavailable' || code === 'internal' || isNetworkMessage(message)) {
    return 'Payment service is not available right now. Try again later.';
  }
  return message || 'Payment failed. Try again.';
}

function positiveNumber(value: unknown): number {
  const num = typeof value === 'number' ? value : Number.NaN;
  return Number.isFinite(num) && num > 0 ? num : 0;
}

export async function getPaystackQuote(): Promise<PaystackQuote> {
  try {
    const result = await requireConvex().action(api.paystack.quote, {});
    const data = (result ?? {}) as unknown as Record<string, unknown>;
    const rawPlans = (data.plans ?? {}) as Record<string, unknown>;
    const monthly = (rawPlans.monthly ?? {}) as Record<string, unknown>;
    const yearly = (rawPlans.yearly ?? {}) as Record<string, unknown>;
    const quote: PaystackQuote = {
      ngnRate: positiveNumber(data.ngnRate),
      ngnRateSource: typeof data.ngnRateSource === 'string' ? data.ngnRateSource : 'live',
      plans: {
        monthly: { usd: positiveNumber(monthly.usd), ngn: positiveNumber(monthly.ngn) },
        yearly: { usd: positiveNumber(yearly.usd), ngn: positiveNumber(yearly.ngn) },
      },
    };
    if (
      !quote.ngnRate ||
      !quote.plans.monthly.usd ||
      !quote.plans.yearly.usd ||
      !quote.plans.monthly.ngn ||
      !quote.plans.yearly.ngn
    ) {
      throw new Error('The price quote is incomplete.');
    }
    return quote;
  } catch (error) {
    throw new Error(paymentErrorMessage(error));
  }
}

export async function createPaystackCheckout(
  plan: BillingPlan,
  currency: BillingCurrency
): Promise<PaystackCheckout> {
  try {
    const result = await requireConvex().action(api.paystack.createCheckout, { plan, currency });
    const data = (result ?? {}) as unknown as Record<string, unknown>;
    const url = typeof data.url === 'string' ? data.url : '';
    const reference = typeof data.reference === 'string' ? data.reference : '';
    if (!url) throw new Error('Paystack did not return a checkout URL.');
    return { url, reference };
  } catch (error) {
    throw new Error(paymentErrorMessage(error));
  }
}

export async function verifyPaystackPayment(
  reference: string
): Promise<{ active: boolean; status: string }> {
  try {
    const result = await requireConvex().action(api.paystack.verify, { reference });
    const data = (result ?? {}) as unknown as Record<string, unknown>;
    const active = data.active === true;
    return {
      active,
      status: typeof data.status === 'string' ? data.status : active ? 'active' : 'pending',
    };
  } catch (error) {
    throw new Error(paymentErrorMessage(error));
  }
}
