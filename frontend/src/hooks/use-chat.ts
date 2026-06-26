"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createConversation,
  fetchConversations,
  fetchMessages,
  fetchProviders,
} from "@/lib/api";
import { streamChat } from "@/lib/sse-client";
import type { ChatMessage, Conversation, ProviderInfo, ProviderName } from "@/types/chat";

const STREAMING_ID = "streaming-assistant";

export function useChat() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    null,
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<ProviderName | null>(null);
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const loadProviders = useCallback(async () => {
    try {
      const data = await fetchProviders();
      setProviders(data);
      if (data[0]) {
        setSelectedProvider((current) => current ?? data[0].name);
        setSelectedModel((current) => current ?? data[0].defaultModel);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load providers");
    }
  }, []);

  const loadConversations = useCallback(async () => {
    setIsLoadingConversations(true);
    setError(null);
    try {
      const data = await fetchConversations();
      setConversations(data);
      if (!activeConversationId && data[0]) {
        setActiveConversationId(data[0].id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load conversations");
    } finally {
      setIsLoadingConversations(false);
    }
  }, [activeConversationId]);

  useEffect(() => {
    loadProviders();
    loadConversations();
  }, [loadProviders, loadConversations]);

  const loadMessages = useCallback(async (conversationId: string) => {
    setIsLoadingMessages(true);
    setError(null);
    try {
      const data = await fetchMessages(conversationId);
      setMessages(
        data.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt,
          provider: m.provider ?? undefined,
          model: m.model ?? undefined,
          usage:
            m.promptTokens != null
              ? {
                promptTokens: m.promptTokens,
                completionTokens: m.completionTokens ?? 0,
                totalTokens: m.totalTokens ?? 0,
                cost: m.cost ?? 0,
              }
              : undefined,
        })),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load messages");
      setMessages([]);
    } finally {
      setIsLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    if (activeConversationId) {
      loadMessages(activeConversationId);
    } else {
      setMessages([]);
    }
  }, [activeConversationId, loadMessages]);

  const handleNewConversation = useCallback(async () => {
    setError(null);
    try {
      const conversation = await createConversation();
      setConversations((prev) => [conversation, ...prev]);
      setActiveConversationId(conversation.id);
      setMessages([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create conversation");
    }
  }, []);

  const handleSelectConversation = useCallback((id: string) => {
    if (isStreaming) return;
    setActiveConversationId(id);
    setError(null);
  }, [isStreaming]);

  const handleProviderChange = useCallback(
    (provider: ProviderName) => {
      const info = providers.find((entry) => entry.name === provider);
      setSelectedProvider(provider);
      setSelectedModel(info?.defaultModel ?? null);
    },
    [providers],
  );

  const sendMessage = useCallback(
    async (content: string) => {
      if (!activeConversationId || !content.trim() || isStreaming) return;
      if (!selectedProvider || !selectedModel) {
        setError("Select a model before sending a message");
        return;
      }

      const trimmed = content.trim();
      setError(null);
      setIsStreaming(true);

      const userMsg: ChatMessage = {
        id: `temp-user-${Date.now()}`,
        role: "user",
        content: trimmed,
      };
      setMessages((prev) => [...prev, userMsg]);

      abortRef.current?.abort();
      abortRef.current = new AbortController();

      try {
        await streamChat(
          activeConversationId,
          trimmed,
          {
            onToken: ({ content: token }) => {
              setMessages((prev) => {
                const without = prev.filter((m) => m.id !== STREAMING_ID);

                return [
                  ...without,
                  {
                    id: STREAMING_ID,
                    role: "assistant",
                    content: token,
                    streaming: true,
                  },
                ];
              });
            },
            onDone: ({ messageId, content: finalContent, provider, model, usage }) => {
              setMessages((prev) => {
                const without = prev.filter((m) => m.id !== STREAMING_ID);
                return [
                  ...without,
                  {
                    id: messageId,
                    role: "assistant",
                    content: finalContent,
                    provider,
                    model,
                    usage,
                  },
                ];
              });
            },
            onError: ({ message }) => {
              setError(message);
              setMessages((prev) => prev.filter((m) => m.id !== STREAMING_ID));
            },
          },
          abortRef.current.signal,
          {
            provider: selectedProvider,
            model: selectedModel,
          },
        );
      } catch (e) {
        console.error("Error during streaming:", e);
        if ((e as Error).name !== "AbortError") {
          setError(e instanceof Error ? e.message : "Failed to send message");
          setMessages((prev) => prev.filter((m) => m.id !== STREAMING_ID));
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [activeConversationId, isStreaming, selectedProvider, selectedModel],
  );

  const activeProvider = providers.find((entry) => entry.name === selectedProvider);

  return {
    conversations,
    activeConversationId,
    messages,
    providers,
    selectedProvider,
    selectedModel,
    activeProvider,
    isLoadingConversations,
    isLoadingMessages,
    isStreaming,
    error,
    setError,
    handleNewConversation,
    handleSelectConversation,
    handleProviderChange,
    setSelectedModel,
    sendMessage,
    refreshConversations: loadConversations,
  };
}
