import { useState, useCallback } from 'react';
import { ActivityIndicator, StyleSheet, View, ScrollView } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InputField } from '@/components/ui/InputField';
import { LockCard } from '@/components/ui/LockCard';
import { PageHeader } from '@/components/ui/PageHeader';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { useSubscription } from '@/services/subscription';
import {
  sendChatMessage,
  fetchChatHistory,
  chatErrorMessage,
  CHAT_PROVIDER_LABELS,
  CHAT_PROVIDERS,
  type ChatProvider,
} from '@/services/chat';
import { Radius, Spacing, useAppTheme } from '@/theme';

type ChatMsg = { role: 'user' | 'assistant'; content: string; provider: ChatProvider };

export default function ChatScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { isPlus, state: subscription } = useSubscription();

  const [provider, setProvider] = useState<ChatProvider>('openrouter');
  const [conversationId, setConversationId] = useState('');
  const [conversations, setConversations] = useState<{ id: string; title: string }[]>([]);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async () => {
    try {
      const histories = await fetchChatHistory();
      setConversations(histories.map((h) => ({ id: h.id, title: h.title || 'Chat' })));
      if (histories.length > 0 && !conversationId) {
        const first = histories[0];
        setConversationId(first.id);
        setMessages(first.messages.map((m) => ({ role: m.role, content: m.content, provider: m.provider })));
      }
    } catch {
      toast.show('Could not load chat history.', 'error');
    }
  }, [conversationId, toast]);

  useFocusEffect(
    useCallback(() => {
      if (isPlus) loadHistory();
    }, [isPlus, loadHistory])
  );

  const selectConversation = async (id: string) => {
    setConversationId(id);
    try {
      const histories = await fetchChatHistory();
      const conv = histories.find((h) => h.id === id);
      if (conv) {
        setMessages(conv.messages.map((m) => ({ role: m.role, content: m.content, provider: m.provider })));
      }
    } catch (e) {
      toast.show(chatErrorMessage(e, 'Could not load messages.'), 'error');
    }
  };

  const startNew = () => {
    setConversationId('');
    setMessages([]);
  };

  const send = async () => {
    const text = input.trim();
    if (!text) return;
    setBusy(true);
    setError('');
    const optimistic: ChatMsg[] = [...messages, { role: 'user', content: text, provider }];
    setMessages(optimistic);
    setInput('');
    try {
      const reply = await sendChatMessage(text, provider, conversationId || undefined);
      setMessages([...optimistic, { role: 'assistant', content: reply.reply, provider: reply.provider }]);
      setConversationId(reply.conversationId);
      toast.show('Reply ready.', 'success');
    } catch (e) {
      const message = chatErrorMessage(e);
      setError(message);
      toast.show(message, 'error');
      setMessages(messages);
    } finally {
      setBusy(false);
    }
  };

  if (!isPlus) {
    return (
      <Screen>
        <PageHeader title="AI Chat" subtitle="Chat with DeepSeek, Qianfan ERNIE or OpenRouter" showBack={false} />
        <LockCard
          message={
            subscription.loading
              ? 'Checking your subscription…'
              : 'AI chat is part of StudyMate Plus. Upgrade to chat with DeepSeek, Qianfan ERNIE or OpenRouter.'
          }
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <PageHeader title="AI Chat" subtitle="Chat with DeepSeek, Qianfan ERNIE or OpenRouter" showBack={false} />

      <View style={styles.providerRow}>
        {CHAT_PROVIDERS.map((p) => (
          <PressableScale
            key={p}
            onPress={() => setProvider(p)}
            scaleTo={0.96}
            style={[
              styles.providerPill,
              {
                backgroundColor: provider === p ? colors.primary : colors.surfaceSoft,
                borderColor: provider === p ? colors.primary : colors.border,
              },
            ]}>
            <AppText variant="caption" color={provider === p ? colors.onPrimary : colors.textSecondary} weight="700">
              {CHAT_PROVIDER_LABELS[p]}
            </AppText>
          </PressableScale>
        ))}
        <PressableScale
          onPress={startNew}
          scaleTo={0.96}
          style={[styles.providerPill, { backgroundColor: colors.surfaceSoft, borderColor: colors.border }]}>
          <AppText variant="caption" color={colors.textSecondary} weight="700">
            New chat
          </AppText>
        </PressableScale>
      </View>

      {conversations.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.convRow} contentContainerStyle={styles.convContent}>
          {conversations.map((c) => (
            <PressableScale
              key={c.id}
              onPress={() => selectConversation(c.id)}
              scaleTo={0.96}
              style={[
                styles.convPill,
                {
                  backgroundColor: conversationId === c.id ? colors.primarySoft : colors.surface,
                  borderColor: conversationId === c.id ? colors.primary : colors.border,
                },
              ]}>
              <AppText variant="caption" color={conversationId === c.id ? colors.primary : colors.textSecondary} weight="600" numberOfLines={1}>
                {c.title}
              </AppText>
            </PressableScale>
          ))}
        </ScrollView>
      ) : null}

      <Card style={styles.messagesCard}>
        <ScrollView style={styles.messagesScroll} contentContainerStyle={styles.messagesContent}>
          {messages.length === 0 ? (
            <AppText variant="body" color={colors.textMuted} align="center">
              Start a conversation. Your chat history is saved and shared across models.
            </AppText>
          ) : null}
          {messages.map((msg, index) => (
            <View
              key={`${msg.role}-${index}`}
              style={[
                styles.bubble,
                msg.role === 'user' ? styles.userBubble : styles.assistantBubble,
                { backgroundColor: msg.role === 'user' ? colors.primary : colors.surfaceSoft },
              ]}>
              <AppText variant="body" color={msg.role === 'user' ? colors.onPrimary : colors.text}>
                {msg.content}
              </AppText>
            </View>
          ))}
          {busy ? (
            <View style={[styles.bubble, styles.assistantBubble, { backgroundColor: colors.surfaceSoft }]}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null}
        </ScrollView>
      </Card>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
          <AppText variant="caption" color={colors.danger}>
            {error}
          </AppText>
        </View>
      ) : null}

      <View style={styles.inputRow}>
        <InputField
          placeholder="Type a message…"
          value={input}
          onChangeText={setInput}
          multiline
          style={styles.input}
        />
        <Button title="Send" icon="paper-plane-outline" loading={busy} onPress={send} style={styles.sendButton} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  providerRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
    flexWrap: 'wrap',
  },
  providerPill: {
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  convRow: {
    marginBottom: Spacing.md,
    maxHeight: 44,
  },
  convContent: {
    gap: Spacing.sm,
    paddingRight: Spacing.md,
  },
  convPill: {
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    maxWidth: 160,
  },
  messagesCard: {
    flex: 1,
    marginBottom: Spacing.md,
  },
  messagesScroll: {
    flex: 1,
  },
  messagesContent: {
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  bubble: {
    borderRadius: Radius.md,
    padding: Spacing.md,
    maxWidth: '85%',
  },
  userBubble: {
    alignSelf: 'flex-end',
  },
  assistantBubble: {
    alignSelf: 'flex-start',
  },
  errorBox: {
    borderRadius: Radius.sm,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  inputRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
  },
  sendButton: {
    minWidth: 90,
  },
});