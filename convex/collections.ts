import { v } from "convex/values";

import { mutation } from "./_generated/server";
import { requireUid } from "./helpers";
import { collectionName } from "./validators";

export const upsert = mutation({
  args: {
    collection: collectionName,
    itemId: v.string(),
    data: v.any(),
  },
  handler: async (ctx, args) => {
    const uid = await requireUid(ctx);
    const now = Date.now();
    const row = await ctx.db
      .query("items")
      .withIndex("by_uid_collection_item", (q) =>
        q.eq("uid", uid).eq("collection", args.collection).eq("itemId", args.itemId)
      )
      .unique();
    if (row) {
      await ctx.db.patch(row._id, { data: args.data, updatedAt: now });
    } else {
      await ctx.db.insert("items", {
        uid,
        collection: args.collection,
        itemId: args.itemId,
        data: args.data,
        updatedAt: now,
      });
    }
  },
});

export const remove = mutation({
  args: {
    collection: collectionName,
    itemId: v.string(),
  },
  handler: async (ctx, args) => {
    const uid = await requireUid(ctx);
    const row = await ctx.db
      .query("items")
      .withIndex("by_uid_collection_item", (q) =>
        q.eq("uid", uid).eq("collection", args.collection).eq("itemId", args.itemId)
      )
      .unique();
    if (row) await ctx.db.delete(row._id);
  },
});
