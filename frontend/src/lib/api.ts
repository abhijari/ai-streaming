import { API_V1 } from "./config";
import type { Conversation, Message, ProviderInfo } from "@/types/chat";

type ApiResponse<T> = {
  success: boolean;
  data: T;
  error?: { message: string };
};

async function handleResponse<T>(res: Response): Promise<T> {
  const body = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !body.success) {
    throw new Error(body.error?.message ?? `Request failed (${res.status})`);
  }
  return body.data;
}

export async function fetchConversations(): Promise<Conversation[]> {
  const res = await fetch(`${API_V1}/conversations`, { cache: "no-store" });
  return handleResponse<Conversation[]>(res);
}

export async function createConversation(title?: string): Promise<Conversation> {
  const res = await fetch(`${API_V1}/conversations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  return handleResponse<Conversation>(res);
}

export async function fetchMessages(conversationId: string): Promise<Message[]> {
  const res = await fetch(`${API_V1}/conversations/${conversationId}/messages`, {
    cache: "no-store",
  });
  return handleResponse<Message[]>(res);
}

export async function fetchProviders(): Promise<ProviderInfo[]> {
  const res = await fetch(`${API_V1}/providers`, { cache: "no-store" });
  return handleResponse<ProviderInfo[]>(res);
}
