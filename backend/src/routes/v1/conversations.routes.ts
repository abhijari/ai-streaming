import { Router } from "express";
import { AppError } from "../../middleware/error-handler.js";
import { validate } from "../../middleware/validate.js";
import {
  conversationIdParamSchema,
  createConversationSchema,
} from "../../schemas/chat.schema.js";
import {
  createConversation,
  getConversationMessages,
  listConversations,
} from "../../services/chat.service.js";

export const conversationsRouter = Router();

conversationsRouter.get("/conversations", async (_req, res, next) => {
  try {
    const conversations = await listConversations();
    res.json({ success: true, data: conversations });
  } catch (error) {
    next(error);
  }
});

conversationsRouter.post(
  "/conversations",
  validate(createConversationSchema),
  async (req, res, next) => {
    try {
      const conversation = await createConversation(req.body.title);
      res.status(201).json({ success: true, data: conversation });
    } catch (error) {
      next(error);
    }
  },
);

conversationsRouter.get(
  "/conversations/:id/messages",
  validate(conversationIdParamSchema, "params"),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const messages = await getConversationMessages(id);
      if (!messages) {
        throw new AppError(404, "Conversation not found", "CONVERSATION_NOT_FOUND");
      }
      res.json({ success: true, data: messages });
    } catch (error) {
      next(error);
    }
  },
);
