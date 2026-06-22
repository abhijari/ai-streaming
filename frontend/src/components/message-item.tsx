"use client";

import clsx from "clsx";
import { MarkdownContent } from "./markdown-content";
import type { ChatMessage } from "@/types/chat";

interface MessageItemProps {
  message: ChatMessage;
}

function formatCost(cost: number) {
  if (cost === 0) return "$0.00";
  if (cost < 0.0001) return "< $0.0001";
  return `$${cost.toFixed(4)}`;
}

export function MessageItem({ message }: MessageItemProps) {
  const isUser = message.role === "user";
  return (
    <div
      className={clsx(
        "flex w-full",
        isUser ? "justify-end" : "justify-start",
      )}
    >
      <div
        className={clsx(
          "max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%]",
          isUser
            ? "bg-[var(--user-bubble)] text-white"
            : "bg-[var(--assistant-bubble)] border border-[var(--border)]",
        )}
      >
        {!isUser && (
          <p className="mb-1 text-xs font-medium text-[var(--muted)]">
            Assistant
            {message.model ? ` · ${message.model}` : ""}
          </p>
        )}
        {isUser ? (
          <p className="whitespace-pre-wrap text-sm">{message.content}</p>
        ) : (
          <MarkdownContent content={message.content} />
        )}
        {message.streaming && (
          <span className="mt-2 inline-block h-4 w-1 animate-pulse rounded bg-[var(--accent)]" />
        )}
        {!isUser && message.usage && !message.streaming && (
          <p className="mt-2 text-[11px] text-[var(--muted)]">
            {message.usage.promptTokens} prompt · {message.usage.completionTokens} completion ·{" "}
            {message.usage.totalTokens} total · {formatCost(message.usage.cost)}
          </p>
        )}
      </div>
    </div>
  );
}
