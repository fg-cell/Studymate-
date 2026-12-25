import { v } from "convex/values";

import { internalQuery, mutation, query } from "./_generated/server";
import { cleanText, requireUid } from "./helpers";

export const getProfile = query({
  args: {},
  handler: async (ctx) => {
    const uid = await requireUid(ctx);
    const row = await ctx.db
      .query("profiles")
      .withIndex("by_uid", (q) => q.eq("uid", uid))
      .unique();
    if (!row) return null;
    return {
      displayName: row.displayName || row.name || null,
      photoUri: row.photoUri || row.photo || null,
      university: row.university || null,
      department: row.department || null,
      level: row.level || null,
      semester: row.semester || null,
    };
  },
});

export const saveProfile = mutation({
  args: {
    displayName: v.string(),
    university: v.string(),
    department: v.string(),
    level: v.string(),
    semester: v.string(),
    photoUri: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const uid = await requireUid(ctx);
    const now = Date.now();
    const photo = args.photoUri ?? "";
    const fields = {
      name: args.displayName,
      displayName: args.displayName,
      photo,
      photoUri: photo,
      university: args.university,
      department: args.department,
      level: args.level,
      semester: args.semester,
      updatedAt: now,
    };
    const row = await ctx.db
      .query("profiles")
      .withIndex("by_uid", (q) => q.eq("uid", uid))
      .unique();
    if (row) {
      await ctx.db.patch(row._id, fields);
    } else {
      await ctx.db.insert("profiles", { uid, createdAt: now, ...fields });
    }
  },
});

export const createUserDoc = mutation({
  args: { name: v.string(), email: v.string() },
  handler: async (ctx, args) => {
    const uid = await requireUid(ctx);
    const now = Date.now();
    const name = cleanText(args.name);
    const email = cleanText(args.email).toLowerCase();
    const row = await ctx.db
      .query("profiles")
      .withIndex("by_uid", (q) => q.eq("uid", uid))
      .unique();
    if (row) {
      const patch: Record<string, string | number> = { updatedAt: now };
      if (name && !row.name && !row.displayName) {
        patch.name = name;
        patch.displayName = name;
      }
      if (email && !row.email) patch.email = email;
      await ctx.db.patch(row._id, patch);
      return;
    }
    await ctx.db.insert("profiles", {
      uid,
      name,
      displayName: name,
      email,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const getByUid = internalQuery({
  args: { uid: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("profiles")
      .withIndex("by_uid", (q) => q.eq("uid", args.uid))
      .unique();
    if (!row) return null;
    return {
      email: row.email ?? "",
      name: row.displayName || row.name || "",
    };
  },
});

export const findUidByEmail = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = cleanText(args.email);
    if (!email) return "";
    for (const candidate of Array.from(new Set([email, email.toLowerCase()]))) {
      const row = await ctx.db
        .query("profiles")
        .withIndex("by_email", (q) => q.eq("email", candidate))
        .first();
      if (row) return row.uid;
    }
    return "";
  },
});
