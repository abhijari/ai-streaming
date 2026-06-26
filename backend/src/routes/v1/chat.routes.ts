import { Router } from "express";
import { endSse, initSse, sendSseEvent } from "../../lib/sse.js";
import { AppError } from "../../middleware/error-handler.js";
import { validate } from "../../middleware/validate.js";
import { chatBodySchema } from "../../schemas/chat.schema.js";
import { streamChatResponse } from "../../services/chat.service.js";

export const chatRouter = Router();

chatRouter.post("/chat", validate(chatBodySchema), async (req, res, next) => {
  try {
    const { conversationId, message, provider, model } = req.body;

    initSse(res);

    sendSseEvent(res, {
      event: "start",
      data: { conversationId },
    });

    for await (const chunk of streamChatResponse(conversationId, message, {
      provider,
      model,
    })) {
      if (chunk.type === "token") {
        sendSseEvent(res, {
          event: "token",
          data: { content: chunk.content },
        });
      } else {
        sendSseEvent(res, {
          event: "done",
          data: {
            messageId: chunk.messageId,
            content: chunk.content,
            provider: chunk.provider,
            model: chunk.model,
            usage: chunk.usage,
          },
        });
      }
    }

    endSse(res);
  } catch (error) {
    console.error("Error in /chat route:", error);
    if (res.headersSent) {
      const message =
        error instanceof AppError ? error.message : "Stream interrupted";
      sendSseEvent(res, { event: "error", data: { message } });
      endSse(res);
      return;
    }
    next(error);
  }
});
