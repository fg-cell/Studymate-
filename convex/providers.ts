import { appError, cleanText } from "./helpers";

export const QIANFAN_ENDPOINT = "https://qianfan.baidubce.com/v2/chat/completions";
export const OPENROUTER_CHAT_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
export const OPENROUTER_MODELS_ENDPOINT = "https://openrouter.ai/api/v1/models";
export const MAX_TEXT_LENGTH = 20000;

const OPENROUTER_ATTEMPTS = 5;
const OPENROUTER_CACHE_MS = 10 * 60 * 1000;
const PREFERRED_FAMILIES = [
  "google/gemma",
  "z-ai/glm",
  "nvidia/nemotron-3",
  "prime-intellect",
  "recursive/flint",
  "particle-ai",
];

type OpenrouterModel = {
  id?: string;
  pricing?: { prompt?: string; completion?: string };
  architecture?: { output_modalities?: string[] };
};

type ProviderReply = { text: string; error: string };

let freeModelCache: { at: number; models: string[] } | null = null;

function startTimeout(ms: number): { signal: AbortSignal; clear: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, clear: () => clearTimeout(timer) };
}

export type ChatMessage = { role: "user" | "assistant" | "system"; content: string };

export function envValue(name: string, fallback = ""): string {
  const value = process.env[name];
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export function requireText(value: unknown): string {
  const text = cleanText(value);
  if (text.length < 20) throw appError("invalid-argument", "Paste at least 20 characters of notes.");
  if (text.length > MAX_TEXT_LENGTH) {
    throw appError("invalid-argument", "Notes are too long. Use 20,000 characters or less.");
  }
  return text;
}

export function parseJsonObject(content: string): Record<string, unknown> {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(content);
  const candidate = fenced ? fenced[1] : content;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) {
    throw appError("internal", "The AI returned an unreadable response. Try again.");
  }
  try {
    const parsed: unknown = JSON.parse(candidate.slice(start, end + 1));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Not an object");
    }
    return parsed as Record<string, unknown>;
  } catch {
    throw appError("internal", "The AI returned an unreadable response. Try again.");
  }
}

export async function callQianfan(apiKey: string, systemPrompt: string, userPrompt: string): Promise<string> {
  if (!apiKey) throw appError("failed-precondition", "QIANFAN_API_KEY is not configured.");
  const model = envValue("QIANFAN_MODEL", "ernie-4.0-turbo-8k");

  let response: Response;
  try {
    response = await fetch(QIANFAN_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.4,
        max_tokens: 2048,
      }),
    });
  } catch {
    throw appError("unavailable", "Could not reach the AI provider. Try again later.");
  }

  if (!response.ok) {
    throw appError("internal", `The AI provider returned an error (${response.status}).`);
  }

  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw appError("internal", "The AI provider returned an empty response.");
  return content;
}

export async function callDeepseek(messages: ChatMessage[]): Promise<string> {
  const apiKey = envValue("DEEPSEEK_API_KEY");
  if (!apiKey) throw appError("failed-precondition", "DEEPSEEK_API_KEY is not configured.");
  const endpoint = envValue("DEEPSEEK_ENDPOINT", "https://api.deepseek.com/v1/chat/completions");
  const model = envValue("DEEPSEEK_MODEL", "deepseek-chat");

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: 1024 }),
    });
  } catch {
    throw appError("unavailable", "Could not reach DeepSeek. Try again later.");
  }
  if (!response.ok) {
    throw appError("internal", `DeepSeek returned an error (${response.status}).`);
  }
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw appError("internal", "DeepSeek returned an empty response.");
  return content;
}

async function fetchFreeOpenrouterModels(): Promise<string[]> {
  const now = Date.now();
  if (freeModelCache && now - freeModelCache.at < OPENROUTER_CACHE_MS) {
    return freeModelCache.models;
  }
  const timeout = startTimeout(15000);
  let models: string[] = [];
  try {
    const response = await fetch(OPENROUTER_MODELS_ENDPOINT, { signal: timeout.signal });
    if (response.ok) {
      const data = (await response.json()) as { data?: OpenrouterModel[] };
      models = (data.data ?? [])
        .filter((entry) => {
          const id = typeof entry.id === "string" ? entry.id : "";
          if (!id) return false;
          const freePrice =
            Number(entry.pricing?.prompt) === 0 && Number(entry.pricing?.completion) === 0;
          const modalities = entry.architecture?.output_modalities;
          const textOut = !Array.isArray(modalities) || modalities.includes("text");
          return freePrice && textOut;
        })
        .map((entry) => entry.id as string)
        .sort((a, b) => familyRank(a) - familyRank(b));
    }
  } catch {
    models = [];
  } finally {
    timeout.clear();
  }
  freeModelCache = { at: now, models };
  return models;
}

function familyRank(id: string): number {
  const index = PREFERRED_FAMILIES.findIndex((family) => id.startsWith(family));
  return index < 0 ? PREFERRED_FAMILIES.length : index;
}

/** Model list to try, in order. Set OPENROUTER_MODEL or OPENROUTER_MODELS to override. */
export async function openrouterModelList(): Promise<string[]> {
  const single = envValue("OPENROUTER_MODEL");
  if (single) return [single];
  const listed = envValue("OPENROUTER_MODELS");
  if (listed) return listed.split(",").map((model) => model.trim()).filter(Boolean);
  const free = await fetchFreeOpenrouterModels();
  const attempts = free.slice(0, OPENROUTER_ATTEMPTS);
  return attempts.length > 0 ? [...attempts, "openrouter/free"] : ["openrouter/free"];
}

async function requestOpenrouter(
  apiKey: string,
  model: string,
  messages: ChatMessage[],
  maxTokens: number
): Promise<ProviderReply> {
  const timeout = startTimeout(45000);
  try {
    const response = await fetch(OPENROUTER_CHAT_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": envValue("APP_URL", "https://studymate.app"),
        "X-Title": "StudyMate",
      },
      body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: maxTokens }),
      signal: timeout.signal,
    });
    if (!response.ok) {
      const body = await response.text();
      return { text: "", error: `${response.status} ${body.slice(0, 160)}` };
    }
    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
      error?: { message?: string };
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content || !content.trim()) {
      return { text: "", error: data.error?.message ?? "empty response" };
    }
    return { text: content, error: "" };
  } catch (error) {
    return { text: "", error: error instanceof Error ? error.message : "request failed" };
  } finally {
    timeout.clear();
  }
}

/** Calls OpenRouter and tries the next model when one fails. */
export async function callOpenrouterChat(messages: ChatMessage[], maxTokens = 1024): Promise<string> {
  const apiKey = envValue("OPENROUTER_API_KEY");
  if (!apiKey) throw appError("failed-precondition", "OPENROUTER_API_KEY is not configured.");
  const models = await openrouterModelList();
  const failures: string[] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const model of models) {
      const reply = await requestOpenrouter(apiKey, model, messages, maxTokens);
      if (reply.text) return reply.text;
      failures.push(`${model}: ${reply.error}`);
      if (isFatalOpenrouterError(reply.error)) throw openrouterFailure(failures);
    }
    // Every model was busy. Wait a moment, then try the list once more.
    if (attempt === 0) await delay(1500);
  }
  throw openrouterFailure(failures);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isFatalOpenrouterError(error: string): boolean {
  return error.startsWith("401") || error.startsWith("402") || error.startsWith("403");
}

function openrouterFailure(failures: string[]) {
  console.warn("OpenRouter failed for every model", failures.slice(0, 6));
  return appError("internal", "The AI models are busy right now. Try again in a moment.");
}

/** Text model for study sets and documents. Uses OpenRouter when it is configured. */
export async function callTextAI(systemPrompt: string, userPrompt: string): Promise<string> {
  if (envValue("OPENROUTER_API_KEY")) {
    return await callOpenrouterChat(
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      3000
    );
  }
  return await callQianfan(envValue("QIANFAN_API_KEY"), systemPrompt, userPrompt);
}

export async function callQianfanChat(messages: ChatMessage[]): Promise<string> {
  const apiKey = envValue("QIANFAN_API_KEY");
  if (!apiKey) throw appError("failed-precondition", "QIANFAN_API_KEY is not configured.");
  const model = envValue("QIANFAN_MODEL", "ernie-4.0-turbo-8k");

  let response: Response;
  try {
    response = await fetch(QIANFAN_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: 1024 }),
    });
  } catch {
    throw appError("unavailable", "Could not reach the AI provider. Try again later.");
  }
  if (!response.ok) {
    throw appError("internal", `The AI provider returned an error (${response.status}).`);
  }
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw appError("internal", "The AI provider returned an empty response.");
  return content;
}
