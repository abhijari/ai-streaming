"use client";

import { MessageItem } from "./message-item";
import type { ChatMessage } from "@/types/chat";

interface MessageListProps {
  messages: ChatMessage[];
  isLoading?: boolean;
  listRef: React.RefObject<HTMLDivElement | null>;
}

export function MessageList({ messages, isLoading, listRef }: MessageListProps) {
  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center text-[var(--muted)]">
        <p className="text-sm">Loading messages…</p>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 text-center text-[var(--muted)]">
        <p className="text-lg font-medium text-[var(--foreground)]">
          Start a conversation
        </p>
        <p className="max-w-md text-sm">
          Send a message to see mocked SSE streaming. Responses accumulate token by
          token, like a real LLM stream.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={listRef}
      className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-6"
      role="log"
      aria-live="polite"
      aria-relevant="additions"
    >
      {messages.map((message) => (
        <MessageItem key={message.id} message={message} />
      ))}
    </div>
  );
}
