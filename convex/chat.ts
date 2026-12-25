import { v } from "convex/values";

import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  action,
  internalMutation,
  internalQuery,
  query,
  type ActionCtx,
  type QueryCtx,
} from "./_generated/server";
import { appError, cleanText, requirePlusUid } from "./helpers";
import { callDeepseek, callOpenrouterChat, callQianfanChat, type ChatMessage } from "./providers";
import { chatProvider, type ChatProviderName } from "./validators";

const CHAT_SYSTEM_PROMPT =
  "You are StudyMate, a helpful study assistant for students. Use the conversation history to answer. Be clear and concise.";

async function requirePlusActionUid(ctx: ActionCtx): Promise<string> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw appError("unauthenticated", "Sign in first.");
  const uid = identity.subject;
  const active: boolean = await ctx.runQuery(internal.subscriptions.isActive, { uid });
  if (!active) throw appError("permission-denied", "StudyMate Plus is required for this feature.");
  return uid;
}

export const ensureConversation = internalMutation({
  args: {
    uid: v.string(),
    conversationId: v.optional(v.string()),
    title: v.string(),
    provider: chatProvider,
  },
  handler: async (ctx, args): Promise<Id<"conversations">> => {
    if (args.conversationId) {
      const id = ctx.db.normalizeId("conversations", args.conversationId);
      if (!id) throw appError("not-found", "Conversation not found.");
      const conv = await ctx.db.get(id);
      if (!conv || conv.uid !== args.uid) throw appError("not-found", "Conversation not found.");
      return id;
    }
    const now = Date.now();
    const title = cleanText(args.title).slice(0, 60) || "Chat";
    return await ctx.db.insert("conversations", {
      uid: args.uid,
      title,
      provider: args.provider,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const getContext = internalQuery({
  args: { uid: v.string(), conversationId: v.id("conversations") },
  handler: async (ctx, args): Promise<ChatMessage[]> => {
    const conv = await ctx.db.get(args.conversationId);
    if (!conv || conv.uid !== args.uid) throw appError("not-found", "Conversation not found.");
    const recent = await ctx.db
      .query("messages")
      .withIndex("by_conversation_created", (q) => q.eq("conversationId", args.conversationId))
      .order("desc")
      .take(20);
    return recent
      .reverse()
      .map((m) => ({ role: m.role as "user" | "assistant", content: cleanText(m.content) }))
      .filter((m) => m.content.length > 0);
  },
});

export const saveTurn = internalMutation({
  args: {
    uid: v.string(),
    conversationId: v.id("conversations"),
    message: v.string(),
    reply: v.string(),
    provider: chatProvider,
  },
  handler: async (ctx, args) => {
    const conv = await ctx.db.get(args.conversationId);
    if (!conv || conv.uid !== args.uid) throw appError("not-found", "Conversation not found.");
    const now = Date.now();
    await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      uid: args.uid,
      role: "user",
      content: args.message,
      provider: args.provider,
      createdAt: now,
    });
    await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      uid: args.uid,
      role: "assistant",
      content: args.reply,
      provider: args.provider,
      createdAt: now + 1,
    });
    await ctx.db.patch(args.conversationId, { updatedAt: now, provider: args.provider });
  },
});

export const send = action({
  args: {
    message: v.string(),
    provider: chatProvider,
    conversationId: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{ conversationId: string; reply: string; provider: ChatProviderName }> => {
    const uid = await requirePlusActionUid(ctx);
    const message = cleanText(args.message);
    if (!message) throw appError("invalid-argument", "Type a message.");
    if (message.length > 4000) throw appError("invalid-argument", "Message is too long.");
    const provider = args.provider;

    const conversationId = await ctx.runMutation(internal.chat.ensureConversation, {
      uid,
      ...(args.conversationId ? { conversationId: args.conversationId } : {}),
      title: message,
      provider,
    });

    const history: ChatMessage[] = await ctx.runQuery(internal.chat.getContext, { uid, conversationId });
    const messages: ChatMessage[] = [
      { role: "system", content: CHAT_SYSTEM_PROMPT },
      ...history,
      { role: "user", content: message },
    ];

    const reply = await replyFor(provider, messages);
    await ctx.runMutation(internal.chat.saveTurn, {
      uid,
      conversationId,
      message,
      reply,
      provider,
    });
    return { conversationId, reply, provider };
  },
});

async function replyFor(provider: ChatProviderName, messages: ChatMessage[]): Promise<string> {
  if (provider === "openrouter") return await callOpenrouterChat(messages);
  if (provider === "deepseek") return await callDeepseek(messages);
  return await callQianfanChat(messages);
}

async function buildHistory(ctx: QueryCtx, uid: string) {
  const conversations = await ctx.db
    .query("conversations")
    .withIndex("by_uid_updated", (q) => q.eq("uid", uid))
    .order("desc")
    .take(20);
  const result = [];
  for (const conv of conversations) {
    const msgs = await ctx.db
      .query("messages")
      .withIndex("by_conversation_created", (q) => q.eq("conversationId", conv._id))
      .order("asc")
      .take(100);
    result.push({
      id: conv._id as string,
      title: conv.title || "Chat",
      provider: conv.provider,
      updatedAt: conv.updatedAt || 0,
      messages: msgs
        .map((m) => ({
          role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
          content: cleanText(m.content),
          provider: m.provider || conv.provider,
          createdAt: m.createdAt || 0,
        }))
        .filter((m) => m.content.length > 0),
    });
  }
  return result;
}

export const history = query({
  args: {},
  handler: async (ctx) => {
    const uid = await requirePlusUid(ctx);
    return { conversations: await buildHistory(ctx, uid) };
  },
});

export const historyForUid = internalQuery({
  args: { uid: v.string() },
  handler: async (ctx, args) => ({ conversations: await buildHistory(ctx, args.uid) }),
});

