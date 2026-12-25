import { v } from "convex/values";

export type ChatProviderName = "deepseek" | "qianfan" | "openrouter";

export const chatProvider = v.union(
  v.literal("deepseek"),
  v.literal("qianfan"),
  v.literal("openrouter")
);

export const collectionName = v.union(v.literal("projects"), v.literal("notes"), v.literal("planner"));

export const chatRole = v.union(v.literal("user"), v.literal("assistant"));
