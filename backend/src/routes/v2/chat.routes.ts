import { Router, Request, Response, NextFunction } from "express";
import { initSse } from "../../lib/sse.js";

export const chatRouter = Router();

const vallidation = (req: Request, res: Response, next: NextFunction) => {
    const { conversationId, message } = req.body;
    if (typeof conversationId !== "string" || typeof message !== "string") {
        return res.status(400).json({ message: "Invalid request body" });
    }
    next();
}

async function* streamChats(_conversationId: string, _message: string) {
    yield { type: "token", content: "Hello, " };
    await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate delay
    yield { type: "token", content: "this is a streamed response1." };
    await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate delay

    yield { type: "token", content: "this is a streamed response2." };
    await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate delay

    yield { type: "token", content: "this is a streamed response3." };
    await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate delay

    yield { type: "done", messageId: "123", content: "Goodbye!" };
}

chatRouter.post("/chat", vallidation, async (req, res) => {

    initSse(res);

    const { conversationId, message } = req.body;

    let finalMessage = "";
    for await (const chunk of streamChats(conversationId, message)) {

        finalMessage += chunk.content;

        let response = {
            content: finalMessage,
        }

        res.write(`event: ${chunk.type}\n`);
        res.write(`data: ${JSON.stringify(response)}\n\n`);
    }

    res.end();
});