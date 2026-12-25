import { httpRouter } from "convex/server";

import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import { envValue } from "./providers";

const http = httpRouter();

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-paystack-signature",
};

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacSha512Hex(secret: string, body: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

http.route({
  path: "/paystack/webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const secretKey = envValue("PAYSTACK_SECRET_KEY");
    if (!secretKey) return new Response("Paystack secret is not configured.", { status: 500 });

    const signature = request.headers.get("x-paystack-signature");
    if (!signature) return new Response("Missing Paystack signature.", { status: 401 });

    const rawBody = await request.text();
    const expected = await hmacSha512Hex(secretKey, rawBody);
    if (!safeEqual(expected, signature.toLowerCase())) {
      return new Response("Invalid Paystack signature.", { status: 401 });
    }

    let event: { event?: string; data?: unknown };
    try {
      event = JSON.parse(rawBody) as { event?: string; data?: unknown };
    } catch {
      return new Response("Invalid JSON.", { status: 400 });
    }

    try {
      if (event.event) {
        await ctx.runAction(internal.paystack.processEvent, {
          event: event.event,
          data: event.data ?? {},
        });
      }
      return jsonResponse({ received: true }, 200);
    } catch {
      return new Response("Webhook handler failed.", { status: 500 });
    }
  }),
});

// External read-only history for a ChatGPT Custom GPT Action or Claude MCP tool.
// Call with: Authorization: Bearer <CHAT_HISTORY_API_KEY>
//            GET https://<deployment>.convex.site/chat-history?uid=<firebase uid>
http.route({
  path: "/chat-history",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const apiKey = envValue("CHAT_HISTORY_API_KEY");
    if (!apiKey) return jsonResponse({ error: "External chat history is not configured." }, 503);

    const header = request.headers.get("authorization") ?? "";
    const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
    if (!token || !safeEqual(token, apiKey)) {
      return jsonResponse({ error: "Unauthorized." }, 401);
    }

    const url = new URL(request.url);
    const uid = (url.searchParams.get("uid") || envValue("CHAT_HISTORY_UID")).trim();
    if (!uid) return jsonResponse({ error: "Missing uid." }, 400);

    const active: boolean = await ctx.runQuery(internal.subscriptions.isActive, { uid });
    if (!active) return jsonResponse({ error: "StudyMate Plus is required for this user." }, 403);

    const data = await ctx.runQuery(internal.chat.historyForUid, { uid });
    return jsonResponse(data, 200);
  }),
});

http.route({
  path: "/chat-history",
  method: "OPTIONS",
  handler: httpAction(async () => new Response(null, { status: 204, headers: CORS_HEADERS })),
});

export default http;
