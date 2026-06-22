import { MessageRole } from "@prisma/client";
import { env } from "../config/env.js";
import {
  getProvider,
  resolveModel,
  resolveProvider,
} from "../lib/llm/factory.js";
import type { ChatRole, ProviderName, TokenUsage } from "../lib/llm/types.js";
import { AppError } from "../middleware/error-handler.js";
import { prisma } from "../lib/prisma.js";

export interface StreamChatOptions {
  provider?: ProviderName;
  model?: string;
}

export interface ChatStreamChunk {
  type: "token";
  content: string;
}

export interface ChatStreamDone {
  type: "done";
  messageId: string;
  content: string;
  provider: ProviderName;
  model: string;
  usage: TokenUsage;
}

export async function ensureDefaultUser() {
  return prisma.user.upsert({
    where: { id: env.DEFAULT_USER_ID },
    update: {},
    create: { id: env.DEFAULT_USER_ID },
  });
}

export async function listConversations() {
  await ensureDefaultUser();
  return prisma.conversation.findMany({
    where: { userId: env.DEFAULT_USER_ID },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      userId: true,
      createdAt: true,
      _count: { select: { messages: true } },
    },
  });
}

export async function createConversation(title?: string) {
  await ensureDefaultUser();
  return prisma.conversation.create({
    data: {
      title: title?.trim() || "New conversation",
      userId: env.DEFAULT_USER_ID,
    },
  });
}

export async function getConversationMessages(conversationId: string) {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId: env.DEFAULT_USER_ID },
  });
  if (!conversation) return null;

  return prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
  });
}

export async function* streamChatResponse(
  conversationId: string,
  userMessage: string,
  options: StreamChatOptions = {},
): AsyncGenerator<ChatStreamChunk | ChatStreamDone> {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId: env.DEFAULT_USER_ID },
  });
  if (!conversation) {
    throw new AppError(404, "Conversation not found", "CONVERSATION_NOT_FOUND");
  }

  await prisma.message.create({
    data: {
      conversationId,
      role: MessageRole.user,
      content: userMessage,
    },
  });

  const history = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
  });

  const messages = history.map((m) => ({
    role: m.role as ChatRole,
    content: m.content,
  }));

  const providerName = resolveProvider(options.provider);
  const model = resolveModel(providerName, options.model);
  const provider = getProvider(providerName);

  let assistantContent = "";
  let usage: TokenUsage | null = null;

  for await (const chunk of provider.streamChat({ messages, model })) {
    if (chunk.type === "token") {
      assistantContent += chunk.content;
      yield { type: "token", content: assistantContent };
    } else {
      usage = chunk.usage;
    }
  }

  const saved = await prisma.message.create({
    data: {
      conversationId,
      role: MessageRole.assistant,
      content: assistantContent,
      provider: providerName,
      model,
      promptTokens: usage?.promptTokens ?? 0,
      completionTokens: usage?.completionTokens ?? 0,
      totalTokens: usage?.totalTokens ?? 0,
      cost: usage?.cost ?? 0,
    },
  });

  yield {
    type: "done",
    messageId: saved.id,
    content: assistantContent,
    provider: providerName,
    model,
    usage: {
      promptTokens: saved.promptTokens ?? 0,
      completionTokens: saved.completionTokens ?? 0,
      totalTokens: saved.totalTokens ?? 0,
      cost: saved.cost ?? 0,
    },
  };
}
