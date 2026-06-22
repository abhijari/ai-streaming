"use client";

import { useAutoScroll } from "@/hooks/use-auto-scroll";
import { useChat } from "@/hooks/use-chat";
import type { ProviderName } from "@/types/chat";
import { ConversationSidebar } from "./conversation-sidebar";
import { MessageInput } from "./message-input";
import { MessageList } from "./message-list";

export function ChatInterface() {
  const {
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
  } = useChat();

  const scrollDeps = messages.map((m) => m.content + m.id).join("|") + isStreaming;
  const { ref: listRef } = useAutoScroll<HTMLDivElement>([scrollDeps]);

  const inputDisabled =
    isStreaming || !activeConversationId || isLoadingMessages || !selectedProvider;

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <div className="hidden h-full shrink-0 md:flex">
        <ConversationSidebar
          conversations={conversations}
          activeId={activeConversationId}
          isLoading={isLoadingConversations}
          onSelect={handleSelectConversation}
          onNew={handleNewConversation}
        />
      </div>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <span className="text-sm font-semibold md:hidden">Chat</span>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
              Provider
              <select
                value={selectedProvider ?? ""}
                onChange={(e) => handleProviderChange(e.target.value as ProviderName)}
                disabled={isStreaming || providers.length === 0}
                className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-sm text-[var(--foreground)]"
              >
                {providers.map((provider) => (
                  <option key={provider.name} value={provider.name}>
                    {provider.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
              Model
              <select
                value={selectedModel ?? ""}
                onChange={(e) => setSelectedModel(e.target.value)}
                disabled={isStreaming || !activeProvider}
                className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-sm text-[var(--foreground)]"
              >
                {activeProvider?.models.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <button
            type="button"
            onClick={handleNewConversation}
            className="text-xs text-[var(--accent-hover)] md:hidden"
          >
            New chat
          </button>
        </header>

        {error && (
          <div
            className="mx-4 mt-4 flex items-center justify-between gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-[var(--error)]"
            role="alert"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="shrink-0 text-xs underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {!activeConversationId && !isLoadingConversations ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-[var(--muted)]">Select or create a conversation to start.</p>
            <button
              type="button"
              onClick={handleNewConversation}
              className="rounded-xl bg-[var(--accent)] px-6 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              New conversation
            </button>
          </div>
        ) : (
          <>
            <MessageList
              messages={messages}
              isLoading={isLoadingMessages}
              listRef={listRef}
            />
            <MessageInput
              onSend={sendMessage}
              disabled={inputDisabled}
              placeholder={
                isStreaming
                  ? "Waiting for response…"
                  : "Ask anything…"
              }
            />
          </>
        )}
      </main>
    </div>
  );
}
