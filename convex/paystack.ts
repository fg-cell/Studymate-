import { ConvexError } from "convex/values";
import { v } from "convex/values";

import { internal } from "./_generated/api";
import {
  action,
  internalAction,
  internalMutation,
  internalQuery,
  type ActionCtx,
} from "./_generated/server";
import { appError, cleanText } from "./helpers";
import { envValue } from "./providers";

const PAYSTACK_API = "https://api.paystack.co";
const FX_URL = "https://open.er-api.com/v6/latest/USD";
const NGN_RATE_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const FALLBACK_NGN_RATE = 1600;

const PLAN_PRICES_USD = { monthly: 4, yearly: 40 } as const;
const PLAN_INTERVAL: Record<BillingPlan, "monthly" | "annually"> = { monthly: "monthly", yearly: "annually" };

type BillingPlan = "monthly" | "yearly";
type BillingCurrency = "USD" | "NGN";

type PaystackResult<T> = { status?: boolean; message?: string; data?: T };

type PaystackPlanData = {
  plan_code?: string;
  name?: string;
  interval?: string;
  amount?: number;
  currency?: string;
};

type PaystackCustomerData = { email?: string; customer_code?: string };

type PaystackTransactionData = {
  status?: string;
  reference?: string;
  amount?: number;
  currency?: string;
  paid_at?: string;
  metadata?: unknown;
  customer?: PaystackCustomerData;
  plan?: PaystackPlanData;
  plan_object?: PaystackPlanData;
  subscription_code?: string;
};

type PaystackSubscriptionEvent = {
  subscription_code?: string;
  status?: string;
  metadata?: unknown;
  customer?: PaystackCustomerData;
  email?: string;
  plan?: PaystackPlanData;
  subscription?: {
    subscription_code?: string;
    metadata?: unknown;
    customer?: PaystackCustomerData;
    plan?: PaystackPlanData;
  };
};

let cachedNgnRate: { rate: number; expiresAt: number } | null = null;

async function getNgnRate(): Promise<{ rate: number; source: "fixed" | "live" | "fallback" }> {
  const fixed = Number(envValue("PAYSTACK_NGN_RATE"));
  if (Number.isFinite(fixed) && fixed > 0) return { rate: fixed, source: "fixed" };
  if (cachedNgnRate && cachedNgnRate.expiresAt > Date.now()) {
    return { rate: cachedNgnRate.rate, source: "live" };
  }
  try {
    const response = await fetch(FX_URL);
    if (response.ok) {
      const data = (await response.json()) as { rates?: { NGN?: number } };
      const rate = Number(data.rates?.NGN);
      if (Number.isFinite(rate) && rate > 0) {
        cachedNgnRate = { rate, expiresAt: Date.now() + NGN_RATE_MAX_AGE_MS };
        return { rate, source: "live" };
      }
    }
  } catch {
    // Use the fallback rate below.
  }
  return { rate: FALLBACK_NGN_RATE, source: "fallback" };
}

function priceFor(plan: BillingPlan, currency: BillingCurrency, ngnRate: number): number {
  const usd = PLAN_PRICES_USD[plan];
  if (currency === "USD") return usd * 100;
  const naira = Math.max(100, Math.round((usd * ngnRate) / 100) * 100);
  return naira * 100;
}

async function paystackRequest<T>(
  secretKey: string,
  path: string,
  init: { method: "GET" | "POST"; body?: Record<string, unknown> } = { method: "GET" }
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${PAYSTACK_API}${path}`, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new Error("Could not reach Paystack. Check your connection and try again.");
  }
  const payload = (await response.json().catch(() => null)) as PaystackResult<T> | null;
  if (!response.ok || !payload?.status || payload.data === undefined) {
    throw new Error(payload?.message || `Paystack returned an error (${response.status}).`);
  }
  return payload.data;
}

function parseMetadata(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function planFromInterval(interval?: string): BillingPlan | undefined {
  if (interval === "annually") return "yearly";
  if (interval === "monthly") return "monthly";
  return undefined;
}

function subscriptionEventParts(data: PaystackSubscriptionEvent) {
  const nested = data.subscription;
  const customer = data.customer ?? nested?.customer;
  return {
    metadata: data.metadata ?? nested?.metadata,
    subscriptionCode: data.subscription_code ?? nested?.subscription_code,
    customerCode: customer?.customer_code,
    email: customer?.email ?? data.email,
    plan: data.plan ?? nested?.plan,
  };
}

async function ensurePaystackPlan(
  ctx: ActionCtx,
  secretKey: string,
  plan: BillingPlan,
  currency: BillingCurrency,
  amount: number
): Promise<string> {
  const key = `${currency.toLowerCase()}_${plan}_${amount}`;
  const cached: string | null = await ctx.runQuery(internal.paystack.getPlanCode, { key });
  if (cached) return cached;

  const created = await paystackRequest<PaystackPlanData>(secretKey, "/plan", {
    method: "POST",
    body: {
      name: `StudyMate Plus ${plan === "monthly" ? "Monthly" : "Yearly"} (${currency})`,
      interval: PLAN_INTERVAL[plan],
      amount,
      currency,
      description: "StudyMate Plus subscription",
      send_invoices: false,
      send_sms: false,
    },
  });
  if (!created.plan_code) throw new Error("Paystack did not return a plan code.");
  await ctx.runMutation(internal.paystack.savePlan, {
    key,
    planCode: created.plan_code,
    plan,
    currency,
    amount,
    interval: PLAN_INTERVAL[plan],
  });
  return created.plan_code;
}

async function resolveUid(
  ctx: ActionCtx,
  data: {
    metadata?: unknown;
    reference?: string;
    customerCode?: string;
    subscriptionCode?: string;
    email?: string;
  }
): Promise<string> {
  const meta = parseMetadata(data.metadata);
  if (typeof meta.uid === "string" && meta.uid) return meta.uid;

  if (data.reference) {
    const uid: string = await ctx.runQuery(internal.paystack.getCheckoutUid, { reference: data.reference });
    if (uid) return uid;
  }
  if (data.customerCode) {
    const uid: string = await ctx.runQuery(internal.paystack.getCustomerUid, { customerCode: data.customerCode });
    if (uid) return uid;
  }
  if (data.subscriptionCode) {
    const uid: string = await ctx.runQuery(internal.paystack.getSubscriptionUid, {
      subscriptionCode: data.subscriptionCode,
    });
    if (uid) return uid;
  }
  if (data.email) {
    const uid: string = await ctx.runQuery(internal.users.findUidByEmail, { email: data.email });
    if (uid) return uid;
  }
  return "";
}

async function recordLinks(
  ctx: ActionCtx,
  uid: string,
  customerCode: string | undefined,
  subscriptionCode: string | undefined,
  email: string | undefined
): Promise<void> {
  if (!customerCode && !subscriptionCode) return;
  await ctx.runMutation(internal.paystack.saveLinks, {
    uid,
    ...(customerCode ? { customerCode } : {}),
    ...(subscriptionCode ? { subscriptionCode } : {}),
    ...(email ? { email } : {}),
  });
}

async function setSubscription(
  ctx: ActionCtx,
  uid: string,
  data: {
    active: boolean;
    status: string;
    billingPlan?: BillingPlan;
    currency?: string;
    paystackCustomerCode?: string;
    paystackSubscriptionCode?: string;
  }
): Promise<void> {
  await ctx.runMutation(internal.subscriptions.setSubscription, {
    uid,
    active: data.active,
    status: data.status,
    ...(data.billingPlan ? { billingPlan: data.billingPlan } : {}),
    ...(data.currency ? { currency: data.currency } : {}),
    ...(data.paystackCustomerCode ? { paystackCustomerCode: data.paystackCustomerCode } : {}),
    ...(data.paystackSubscriptionCode ? { paystackSubscriptionCode: data.paystackSubscriptionCode } : {}),
  });
}

async function applyChargeSuccess(
  ctx: ActionCtx,
  secretKey: string,
  charge: PaystackTransactionData
): Promise<void> {
  const metadata = parseMetadata(charge.metadata);
  const customerCode = charge.customer?.customer_code;
  const email = charge.customer?.email;
  const subscriptionCode = charge.subscription_code;

  const uid = await resolveUid(ctx, {
    metadata: charge.metadata,
    reference: charge.reference,
    customerCode,
    subscriptionCode,
    email,
  });
  if (!uid) return;

  let billingPlan = planFromInterval(charge.plan?.interval ?? charge.plan_object?.interval);
  if (!billingPlan && (metadata.plan === "monthly" || metadata.plan === "yearly")) {
    billingPlan = metadata.plan;
  }
  const planCode = charge.plan?.plan_code;
  if (!billingPlan && planCode) {
    try {
      const planData = await paystackRequest<PaystackPlanData>(secretKey, `/plan/${encodeURIComponent(planCode)}`, {
        method: "GET",
      });
      billingPlan = planFromInterval(planData.interval);
    } catch {
      // Leave the plan field unchanged when Paystack cannot report the interval.
    }
  }

  await recordLinks(ctx, uid, customerCode, subscriptionCode, email);
  await setSubscription(ctx, uid, {
    active: true,
    status: "active",
    billingPlan,
    currency: charge.currency,
    paystackCustomerCode: customerCode,
    paystackSubscriptionCode: subscriptionCode,
  });
}

async function applySubscriptionEvent(
  ctx: ActionCtx,
  uid: string,
  active: boolean,
  status: string,
  data: PaystackSubscriptionEvent
): Promise<void> {
  const parts = subscriptionEventParts(data);
  await recordLinks(ctx, uid, parts.customerCode, parts.subscriptionCode, parts.email);
  await setSubscription(ctx, uid, {
    active,
    status,
    billingPlan: planFromInterval(parts.plan?.interval),
    currency: parts.plan?.currency,
    paystackCustomerCode: parts.customerCode,
    paystackSubscriptionCode: parts.subscriptionCode,
  });
}

export const getPlanCode = internalQuery({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("paystackPlans")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();
    return row?.planCode ?? null;
  },
});

export const savePlan = internalMutation({
  args: {
    key: v.string(),
    planCode: v.string(),
    plan: v.string(),
    currency: v.string(),
    amount: v.number(),
    interval: v.string(),
  },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("paystackPlans")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();
    const fields = {
      planCode: args.planCode,
      plan: args.plan,
      currency: args.currency,
      amount: args.amount,
      interval: args.interval,
      updatedAt: Date.now(),
    };
    if (row) {
      await ctx.db.patch(row._id, fields);
    } else {
      await ctx.db.insert("paystackPlans", { key: args.key, ...fields });
    }
  },
});

export const getCheckoutUid = internalQuery({
  args: { reference: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("paystackCheckouts")
      .withIndex("by_reference", (q) => q.eq("reference", args.reference))
      .unique();
    return row?.uid ?? "";
  },
});

export const saveCheckout = internalMutation({
  args: {
    reference: v.string(),
    uid: v.string(),
    plan: v.string(),
    currency: v.string(),
    amount: v.number(),
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("paystackCheckouts")
      .withIndex("by_reference", (q) => q.eq("reference", args.reference))
      .unique();
    if (row) {
      await ctx.db.patch(row._id, {
        uid: args.uid,
        plan: args.plan,
        currency: args.currency,
        amount: args.amount,
        email: args.email,
      });
      return;
    }
    await ctx.db.insert("paystackCheckouts", {
      reference: args.reference,
      uid: args.uid,
      plan: args.plan,
      currency: args.currency,
      amount: args.amount,
      email: args.email,
      createdAt: Date.now(),
    });
  },
});

export const getCustomerUid = internalQuery({
  args: { customerCode: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("paystackCustomers")
      .withIndex("by_customer_code", (q) => q.eq("customerCode", args.customerCode))
      .unique();
    return row?.uid ?? "";
  },
});

export const getSubscriptionUid = internalQuery({
  args: { subscriptionCode: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("paystackSubscriptions")
      .withIndex("by_subscription_code", (q) => q.eq("subscriptionCode", args.subscriptionCode))
      .unique();
    return row?.uid ?? "";
  },
});

export const saveLinks = internalMutation({
  args: {
    uid: v.string(),
    customerCode: v.optional(v.string()),
    subscriptionCode: v.optional(v.string()),
    email: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    if (args.customerCode) {
      const row = await ctx.db
        .query("paystackCustomers")
        .withIndex("by_customer_code", (q) => q.eq("customerCode", args.customerCode as string))
        .unique();
      const fields = { uid: args.uid, ...(args.email ? { email: args.email } : {}), updatedAt: now };
      if (row) {
        await ctx.db.patch(row._id, fields);
      } else {
        await ctx.db.insert("paystackCustomers", { customerCode: args.customerCode, ...fields });
      }
    }
    if (args.subscriptionCode) {
      const row = await ctx.db
        .query("paystackSubscriptions")
        .withIndex("by_subscription_code", (q) => q.eq("subscriptionCode", args.subscriptionCode as string))
        .unique();
      const fields = { uid: args.uid, updatedAt: now };
      if (row) {
        await ctx.db.patch(row._id, fields);
      } else {
        await ctx.db.insert("paystackSubscriptions", { subscriptionCode: args.subscriptionCode, ...fields });
      }
    }
  },
});

export const quote = action({
  args: {},
  handler: async (): Promise<{
    ngnRate: number;
    ngnRateSource: "fixed" | "live" | "fallback";
    plans: Record<BillingPlan, { usd: number; ngn: number }>;
  }> => {
    const { rate, source } = await getNgnRate();
    return {
      ngnRate: rate,
      ngnRateSource: source,
      plans: {
        monthly: { usd: priceFor("monthly", "USD", rate), ngn: priceFor("monthly", "NGN", rate) },
        yearly: { usd: priceFor("yearly", "USD", rate), ngn: priceFor("yearly", "NGN", rate) },
      },
    };
  },
});

export const createCheckout = action({
  args: {
    plan: v.union(v.literal("monthly"), v.literal("yearly")),
    currency: v.union(v.literal("USD"), v.literal("NGN")),
  },
  handler: async (ctx, args): Promise<{ url: string; reference: string }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw appError("unauthenticated", "Sign in first.");
    const uid = identity.subject;

    const secretKey = envValue("PAYSTACK_SECRET_KEY");
    if (!secretKey) throw appError("failed-precondition", "Paystack is not configured.");

    const plan = args.plan;
    const currency = args.currency;

    let email = typeof identity.email === "string" ? identity.email : "";
    if (!email) {
      const profile: { email: string; name: string } | null = await ctx.runQuery(internal.users.getByUid, { uid });
      email = profile?.email ?? "";
    }
    if (!email) throw appError("failed-precondition", "Your account needs an email address.");

    const reference = `sm_${uid.slice(0, 8)}_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;

    try {
      const { rate } = await getNgnRate();
      const amount = priceFor(plan, currency, rate);
      const planCode = await ensurePaystackPlan(ctx, secretKey, plan, currency, amount);
      const appUrl = envValue("APP_URL").replace(/\/+$/, "");
      const transaction = await paystackRequest<{ authorization_url?: string; reference?: string }>(
        secretKey,
        "/transaction/initialize",
        {
          method: "POST",
          body: {
            email,
            amount,
            currency,
            plan: planCode,
            reference,
            metadata: { uid, plan, currency },
            ...(appUrl ? { callback_url: `${appUrl}/subscription?paystack=success` } : {}),
          },
        }
      );
      if (!transaction.authorization_url) throw new Error("Paystack did not return a checkout URL.");

      await ctx.runMutation(internal.paystack.saveCheckout, {
        reference,
        uid,
        plan,
        currency,
        amount,
        email,
      });

      return { url: transaction.authorization_url, reference: transaction.reference || reference };
    } catch (error) {
      if (error instanceof ConvexError) throw error;
      throw appError(
        "failed-precondition",
        error instanceof Error ? error.message : "Could not start Paystack checkout."
      );
    }
  },
});

export const verify = action({
  args: { reference: v.string() },
  handler: async (ctx, args): Promise<{ active: boolean; status: string }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw appError("unauthenticated", "Sign in first.");
    const uid = identity.subject;

    const secretKey = envValue("PAYSTACK_SECRET_KEY");
    if (!secretKey) throw appError("failed-precondition", "Paystack is not configured.");

    const reference = cleanText(args.reference);
    if (!reference) throw appError("invalid-argument", "Missing payment reference.");

    let transaction: PaystackTransactionData;
    try {
      transaction = await paystackRequest<PaystackTransactionData>(
        secretKey,
        `/transaction/verify/${encodeURIComponent(reference)}`,
        { method: "GET" }
      );
    } catch (error) {
      throw appError("failed-precondition", error instanceof Error ? error.message : "Could not check the payment.");
    }

    if (transaction.status !== "success") {
      return { active: false, status: transaction.status || "pending" };
    }

    const metadata = parseMetadata(transaction.metadata);
    let ownerUid = typeof metadata.uid === "string" && metadata.uid ? metadata.uid : "";
    if (!ownerUid) ownerUid = await resolveUid(ctx, { reference });
    if (ownerUid !== uid) {
      throw appError("permission-denied", "This payment belongs to another account.");
    }

    await applyChargeSuccess(ctx, secretKey, transaction);
    return { active: true, status: "active" };
  },
});

export const processEvent = internalAction({
  args: { event: v.string(), data: v.any() },
  handler: async (ctx, args): Promise<void> => {
    const secretKey = envValue("PAYSTACK_SECRET_KEY");
    if (!secretKey) throw appError("failed-precondition", "Paystack is not configured.");
    const raw = (args.data ?? {}) as Record<string, unknown>;

    if (args.event === "charge.success") {
      const charge = raw as unknown as PaystackTransactionData;
      if (charge.status === "success") await applyChargeSuccess(ctx, secretKey, charge);
      return;
    }

    const targets: Record<string, { active: boolean; status: string }> = {
      "subscription.create": { active: true, status: "active" },
      "subscription.not_renew": { active: true, status: "non_renewing" },
      "subscription.disable": { active: false, status: "disabled" },
      "invoice.payment_failed": { active: false, status: "past_due" },
    };
    const target = targets[args.event];
    if (!target) return;

    const data = raw as unknown as PaystackSubscriptionEvent;
    const parts = subscriptionEventParts(data);
    const uid = await resolveUid(ctx, {
      metadata: parts.metadata,
      subscriptionCode: parts.subscriptionCode,
      customerCode: parts.customerCode,
      email: parts.email,
    });
    if (uid) await applySubscriptionEvent(ctx, uid, target.active, target.status, data);
  },
});
