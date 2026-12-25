import { v } from "convex/values";

import { internalMutation, internalQuery, query } from "./_generated/server";
import { requireUid } from "./helpers";

export const getCurrent = query({
  args: {},
  handler: async (ctx) => {
    const uid = await requireUid(ctx);
    const row = await ctx.db
      .query("subscriptions")
      .withIndex("by_uid", (q) => q.eq("uid", uid))
      .unique();
    const active = row?.active === true;
    return {
      active,
      status: row?.status ?? (active ? "active" : "inactive"),
    };
  },
});

export const isActive = internalQuery({
  args: { uid: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("subscriptions")
      .withIndex("by_uid", (q) => q.eq("uid", args.uid))
      .unique();
    return row?.active === true;
  },
});

export const setSubscription = internalMutation({
  args: {
    uid: v.string(),
    active: v.boolean(),
    status: v.string(),
    billingPlan: v.optional(v.string()),
    currency: v.optional(v.string()),
    provider: v.optional(v.string()),
    paystackCustomerCode: v.optional(v.string()),
    paystackSubscriptionCode: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("subscriptions")
      .withIndex("by_uid", (q) => q.eq("uid", args.uid))
      .unique();
    const fields = {
      active: args.active,
      status: args.status,
      plan: args.active ? "Plus" : "Free",
      provider: args.provider ?? "paystack",
      ...(args.billingPlan !== undefined ? { billingPlan: args.billingPlan } : {}),
      ...(args.currency !== undefined ? { currency: args.currency } : {}),
      ...(args.paystackCustomerCode !== undefined ? { paystackCustomerCode: args.paystackCustomerCode } : {}),
      ...(args.paystackSubscriptionCode !== undefined
        ? { paystackSubscriptionCode: args.paystackSubscriptionCode }
        : {}),
      updatedAt: Date.now(),
    };
    if (row) {
      await ctx.db.patch(row._id, fields);
    } else {
      await ctx.db.insert("subscriptions", { uid: args.uid, ...fields });
    }
  },
});
