import { api } from '../../convex/_generated/api';

import { errorInfo, isNetworkMessage, requireConvex } from './convex';

export type ChatProvider = 'deepseek' | 'qianfan' | 'openrouter';

export const CHAT_PROVIDERS: ChatProvider[] = ['openrouter', 'deepseek', 'qianfan'];

export const CHAT_PROVIDER_LABELS: Record<ChatProvider, string> = {
  openrouter: 'OpenRouter',
  deepseek: 'DeepSeek',
  qianfan: 'Qianfan ERNIE',
};

function toChatProvider(value: unknown, fallback: ChatProvider = 'qianfan'): ChatProvider {
  return value === 'deepseek' || value === 'qianfan' || value === 'openrouter' ? value : fallback;
}

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  provider: ChatProvider;
  createdAt: number;
};

export type ChatConversation = {
  id: string;
  title: string;
  provider: ChatProvider;
  updatedAt: number;
  messages: ChatMessage[];
};

export type ChatReply = {
  conversationId: string;
  reply: string;
  provider: ChatProvider;
};

export function chatErrorMessage(error: unknown, fallback = 'Could not send message. Try again.'): string {
  const { code, message } = errorInfo(error);
  if (code === 'unauthenticated') return 'Sign in to use AI Chat.';
  if (code === 'permission-denied') return 'StudyMate Plus is required for AI chat.';
  if (code === 'invalid-argument' || code === 'failed-precondition' || code === 'not-found') {
    return message || fallback;
  }
  if (code === 'unavailable' || code === 'internal' || isNetworkMessage(message)) {
    return 'Could not reach the AI chat service. Try again later.';
  }
  return message || fallback;
}

export async function sendChatMessage(
  message: string,
  provider: ChatProvider,
  conversationId?: string
): Promise<ChatReply> {
  const result = await requireConvex().action(api.chat.send, {
    message,
    provider,
    ...(conversationId ? { conversationId } : {}),
  });
  const reply = typeof result?.reply === 'string' ? result.reply : '';
  const id = typeof result?.conversationId === 'string' ? result.conversationId : '';
  const usedProvider = toChatProvider(result?.provider);
  if (!reply || !id) throw new Error('The chat did not return a reply.');
  return { conversationId: id, reply, provider: usedProvider };
}

export async function fetchChatHistory(): Promise<ChatConversation[]> {
  const data = (await requireConvex().query(api.chat.history, {})) as
    | { conversations?: unknown }
    | undefined;
  const raw = Array.isArray(data?.conversations) ? data.conversations : [];
  return raw
    .map((entry) => {
      const item = (entry ?? {}) as Record<string, unknown>;
      const messages = Array.isArray(item.messages)
        ? item.messages
            .map((m) => {
              const md = (m ?? {}) as Record<string, unknown>;
              return {
                role: md.role === 'assistant' ? ('assistant' as const) : ('user' as const),
                content: typeof md.content === 'string' ? md.content : '',
                provider: toChatProvider(md.provider),
                createdAt: typeof md.createdAt === 'number' ? md.createdAt : 0,
              };
            })
            .filter((m) => m.content)
        : [];
      return {
        id: typeof item.id === 'string' ? item.id : '',
        title: typeof item.title === 'string' ? item.title : 'Chat',
        provider: toChatProvider(item.provider),
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : 0,
        messages,
      };
    })
    .filter((c) => c.id);
}
