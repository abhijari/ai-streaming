export type MessageRole = "user" | "assistant" | "system";

export interface Message {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  createdAt: string;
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
}

export type SseTokenEvent = { content: string };
export type SseDoneEvent = { messageId: string; content: string };
export type SseErrorEvent = { message: string };
