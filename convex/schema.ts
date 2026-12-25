import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import { chatProvider, chatRole, collectionName } from "./validators";

export default defineSchema({
  profiles: defineTable({
    uid: v.string(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    displayName: v.optional(v.string()),
    photo: v.optional(v.string()),
    photoUri: v.optional(v.string()),
    university: v.optional(v.string()),
    department: v.optional(v.string()),
    level: v.optional(v.string()),
    semester: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_uid", ["uid"])
    .index("by_email", ["email"]),

  items: defineTable({
    uid: v.string(),
    collection: collectionName,
    itemId: v.string(),
    data: v.any(),
    updatedAt: v.number(),
  }).index("by_uid_collection_item", ["uid", "collection", "itemId"]),

  files: defineTable({
    uid: v.string(),
    fileId: v.string(),
    storageId: v.id("_storage"),
    name: v.string(),
    mimeType: v.string(),
    size: v.number(),
    createdAt: v.number(),
  })
    .index("by_uid", ["uid"])
    .index("by_uid_file", ["uid", "fileId"]),

  subscriptions: defineTable({
    uid: v.string(),
    active: v.boolean(),
    status: v.string(),
    plan: v.string(),
    provider: v.optional(v.string()),
    billingPlan: v.optional(v.string()),
    currency: v.optional(v.string()),
    paystackCustomerCode: v.optional(v.string()),
    paystackSubscriptionCode: v.optional(v.string()),
    updatedAt: v.number(),
  }).index("by_uid", ["uid"]),

  conversations: defineTable({
    uid: v.string(),
    title: v.string(),
    provider: chatProvider,
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_uid_updated", ["uid", "updatedAt"]),

  messages: defineTable({
    conversationId: v.id("conversations"),
    uid: v.string(),
    role: chatRole,
    content: v.string(),
    provider: chatProvider,
    createdAt: v.number(),
  }).index("by_conversation_created", ["conversationId", "createdAt"]),

  paystackPlans: defineTable({
    key: v.string(),
    planCode: v.string(),
    plan: v.string(),
    currency: v.string(),
    amount: v.number(),
    interval: v.string(),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),

  paystackCheckouts: defineTable({
    reference: v.string(),
    uid: v.string(),
    plan: v.string(),
    currency: v.string(),
    amount: v.number(),
    email: v.string(),
    createdAt: v.number(),
  }).index("by_reference", ["reference"]),

  paystackCustomers: defineTable({
    customerCode: v.string(),
    uid: v.string(),
    email: v.optional(v.string()),
    updatedAt: v.number(),
  }).index("by_customer_code", ["customerCode"]),

  paystackSubscriptions: defineTable({
    subscriptionCode: v.string(),
    uid: v.string(),
    updatedAt: v.number(),
  }).index("by_subscription_code", ["subscriptionCode"]),
});
