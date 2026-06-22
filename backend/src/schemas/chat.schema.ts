import { z } from "zod";
import { PROVIDER_NAMES } from "../lib/llm/types.js";

export const chatBodySchema = z.object({
  conversationId: z.string().min(1),
  message: z.string().min(1).max(32000),
  provider: z.enum(PROVIDER_NAMES as [string, ...string[]]).optional(),
  model: z.string().min(1).max(100).optional(),
});

export const createConversationSchema = z.object({
  title: z.string().min(1).max(200).optional(),
});

export const conversationIdParamSchema = z.object({
  id: z.string().min(1),
});
