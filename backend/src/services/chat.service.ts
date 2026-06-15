import { MessageRole } from "@prisma/client";
import { env } from "../config/env.js";
import { AppError } from "../middleware/error-handler.js";
import { prisma } from "../lib/prisma.js";
import { aiStreamResponse } from "./ai-model-stream.js";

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
): AsyncGenerator<
  | { type: "token"; content: string }
  | { type: "done"; messageId: string; content: string }
> {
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
  const historyMessages = history.map((m) => ({ role: m.role, content: m.content }));
  let assistantContent = "";

  for await (const token of aiStreamResponse(userMessage, historyMessages)) {
    console.log("Token:", token);
    assistantContent += token;
    yield { type: "token", content: assistantContent };
  }

  const saved = await prisma.message.create({
    data: {
      conversationId,
      role: MessageRole.assistant,
      content: assistantContent,
    },
  });

  yield { type: "done", messageId: saved.id, content: assistantContent };
}
