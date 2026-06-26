export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string | null;
  tool_call_id?: string | null;
  tool_calls?: any | null;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cost: number;
}

export type StreamChunk =
  | { type: "token"; content: string }
  | { type: "usage"; usage: TokenUsage }
  | { type: "tool"; toolName: string; toolInput: any; toolOutput: any, tool_call_id: string, toolCalls: any[] };

export interface StreamChatParams {
  messages: ChatMessage[];
  model: string;
}

export interface LLMProvider {
  readonly name: ProviderName;
  streamChat(params: StreamChatParams): AsyncGenerator<StreamChunk>;
}

export type ProviderName = "groq" | "google" | "anthropic";

export const PROVIDER_NAMES: ProviderName[] = ["groq", "google", "anthropic"];

export interface ProviderInfo {
  name: ProviderName;
  label: string;
  defaultModel: string;
  models: string[];
}
