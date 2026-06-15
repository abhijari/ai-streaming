"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createConversation,
  fetchConversations,
  fetchMessages,
} from "@/lib/api";
import { streamChat } from "@/lib/sse-client";
import type { ChatMessage, Conversation } from "@/types/chat";

const STREAMING_ID = "streaming-assistant";

export function useChat() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    null,
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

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
    loadConversations();
  }, [loadConversations]);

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

  const sendMessage = useCallback(
    async (content: string) => {
      if (!activeConversationId || !content.trim() || isStreaming) return;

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
            onDone: ({ messageId, content: finalContent }) => {
              setMessages((prev) => {
                const without = prev.filter((m) => m.id !== STREAMING_ID);
                return [
                  ...without,
                  {
                    id: messageId,
                    role: "assistant",
                    content: finalContent,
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
        );
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          setError(e instanceof Error ? e.message : "Failed to send message");
          setMessages((prev) => prev.filter((m) => m.id !== STREAMING_ID));
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [activeConversationId, isStreaming],
  );

  return {
    conversations,
    activeConversationId,
    messages,
    isLoadingConversations,
    isLoadingMessages,
    isStreaming,
    error,
    setError,
    handleNewConversation,
    handleSelectConversation,
    sendMessage,
    refreshConversations: loadConversations,
  };
}
