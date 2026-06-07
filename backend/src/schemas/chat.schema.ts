import { z } from "zod";

export const chatBodySchema = z.object({
  conversationId: z.string().min(1),
  message: z.string().min(1).max(32000),
});

export const createConversationSchema = z.object({
  title: z.string().min(1).max(200).optional(),
});

export const conversationIdParamSchema = z.object({
  id: z.string().min(1),
});
