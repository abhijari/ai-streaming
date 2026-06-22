export type MessageRole = "user" | "assistant" | "system";

export type ProviderName = "groq" | "google" | "anthropic";

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cost: number;
}

export interface Message {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  provider?: string | null;
  model?: string | null;
  promptTokens?: number | null;
  completionTokens?: number | null;
  totalTokens?: number | null;
  cost?: number | null;
}

export interface Conversation {
  id: string;
  title: string;
  userId: string;
  createdAt: string;
  _count?: { messages: number };
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt?: string;
  streaming?: boolean;
  provider?: string;
  model?: string;
  usage?: TokenUsage;
}

export interface ProviderInfo {
  name: ProviderName;
  label: string;
  defaultModel: string;
  models: string[];
}

export type SseTokenEvent = { content: string };
export type SseDoneEvent = {
  messageId: string;
  content: string;
  provider: ProviderName;
  model: string;
  usage: TokenUsage;
};
export type SseErrorEvent = { message: string };
