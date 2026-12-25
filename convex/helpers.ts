import { ConvexError } from "convex/values";

import type { MutationCtx, QueryCtx } from "./_generated/server";

export type ErrorCode =
  | "unauthenticated"
  | "permission-denied"
  | "invalid-argument"
  | "failed-precondition"
  | "not-found"
  | "unavailable"
  | "internal";

export function appError(code: ErrorCode, message: string): ConvexError<{ code: ErrorCode; message: string }> {
  return new ConvexError({ code, message });
}

export function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Returns the Firebase uid of the signed-in user. */
export async function requireUid(ctx: QueryCtx | MutationCtx | { auth: Pick<QueryCtx["auth"], "getUserIdentity"> }): Promise<string> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw appError("unauthenticated", "Sign in first.");
  return identity.subject;
}

/** Plus is verified on the server from the subscriptions table. */
export async function requirePlusUid(ctx: QueryCtx | MutationCtx): Promise<string> {
  const uid = await requireUid(ctx);
  const row = await ctx.db.query("subscriptions").withIndex("by_uid", (q) => q.eq("uid", uid)).unique();
  if (!row?.active) {
    throw appError("permission-denied", "StudyMate Plus is required for this feature.");
  }
  return uid;
}
