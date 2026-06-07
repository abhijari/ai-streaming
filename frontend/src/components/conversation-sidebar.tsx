"use client";

import clsx from "clsx";
import type { Conversation } from "@/types/chat";

interface ConversationSidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  isLoading?: boolean;
  onSelect: (id: string) => void;
  onNew: () => void;
}

export function ConversationSidebar({
  conversations,
  activeId,
  isLoading,
  onSelect,
  onNew,
}: ConversationSidebarProps) {
  return (
    <aside className="flex h-full w-full flex-col border-r border-[var(--border)] bg-[var(--surface)] md:w-72 lg:w-80">
      <div className="flex items-center justify-between border-b border-[var(--border)] p-4">
        <h1 className="text-sm font-semibold tracking-tight">AI Streaming Chat</h1>
        <button
          type="button"
          onClick={onNew}
          className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
        >
          New
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto p-2" aria-label="Conversations">
        {isLoading && (
          <p className="px-3 py-2 text-xs text-[var(--muted)]">Loading…</p>
        )}
        {!isLoading && conversations.length === 0 && (
          <p className="px-3 py-2 text-xs text-[var(--muted)]">
            No conversations yet. Create one to begin.
          </p>
        )}
        <ul className="space-y-1">
          {conversations.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onSelect(c.id)}
                className={clsx(
                  "w-full rounded-lg px-3 py-2 text-left text-sm transition",
                  activeId === c.id
                    ? "bg-[var(--surface-hover)] text-[var(--foreground)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]",
                )}
              >
                <span className="line-clamp-1 font-medium">{c.title}</span>
                {c._count && (
                  <span className="mt-0.5 block text-xs opacity-70">
                    {c._count.messages} message{c._count.messages === 1 ? "" : "s"}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
