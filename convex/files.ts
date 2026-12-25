import { v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { appError, requireUid } from "./helpers";

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUid(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const saveFile = mutation({
  args: {
    fileId: v.string(),
    storageId: v.id("_storage"),
    name: v.string(),
    mimeType: v.string(),
    size: v.number(),
    createdAt: v.number(),
  },
  handler: async (ctx, args) => {
    const uid = await requireUid(ctx);
    const row = await ctx.db
      .query("files")
      .withIndex("by_uid_file", (q) => q.eq("uid", uid).eq("fileId", args.fileId))
      .unique();
    const fields = {
      storageId: args.storageId,
      name: args.name,
      mimeType: args.mimeType,
      size: args.size,
      createdAt: args.createdAt,
    };
    if (row) {
      if (row.storageId !== args.storageId) {
        try {
          await ctx.storage.delete(row.storageId);
        } catch {
          // The old object may already be gone.
        }
      }
      await ctx.db.patch(row._id, fields);
    } else {
      await ctx.db.insert("files", { uid, fileId: args.fileId, ...fields });
    }
    const url = await ctx.storage.getUrl(args.storageId);
    if (!url) throw appError("internal", "Could not save the file.");
    return { url, path: args.storageId };
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const uid = await requireUid(ctx);
    const rows = await ctx.db
      .query("files")
      .withIndex("by_uid", (q) => q.eq("uid", uid))
      .collect();
    const result = [];
    for (const row of rows) {
      const url = await ctx.storage.getUrl(row.storageId);
      if (!url) continue;
      result.push({
        id: row.fileId,
        name: row.name,
        url,
        path: row.storageId as string,
        createdAt: row.createdAt,
        mimeType: row.mimeType,
        size: row.size,
      });
    }
    return result;
  },
});

export const remove = mutation({
  args: { fileId: v.string() },
  handler: async (ctx, args) => {
    const uid = await requireUid(ctx);
    const row = await ctx.db
      .query("files")
      .withIndex("by_uid_file", (q) => q.eq("uid", uid).eq("fileId", args.fileId))
      .unique();
    if (!row) return;
    await ctx.db.delete(row._id);
    try {
      await ctx.storage.delete(row.storageId);
    } catch {
      // The stored object may already be gone.
    }
  },
});
