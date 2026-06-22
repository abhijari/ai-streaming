import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../../../config/env.js";
import { calculateCost } from "../pricing.js";
import type { ChatMessage, LLMProvider, StreamChatParams, TokenUsage } from "../types.js";

const client = new GoogleGenerativeAI(env.GOOGLE_AI_API_KEY);

type GeminiRole = "user" | "model";

function toGeminiHistory(messages: ChatMessage[]) {
  const history: { role: GeminiRole; parts: { text: string }[] }[] = [];

  for (const message of messages.slice(0, -1)) {
    if (message.role === "system") continue;

    history.push({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    });
  }

  return history;
}

function getSystemInstruction(messages: ChatMessage[]) {
  return messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n\n");
}

function buildUsage(model: string, meta: { promptTokenCount?: number; candidatesTokenCount?: number; totalTokenCount?: number }): TokenUsage {
  const promptTokens = meta.promptTokenCount ?? 0;
  const completionTokens = meta.candidatesTokenCount ?? 0;
  const totalTokens = meta.totalTokenCount ?? promptTokens + completionTokens;

  return {
    promptTokens,
    completionTokens,
    totalTokens,
    cost: calculateCost("google", model, promptTokens, completionTokens),
  };
}

export const googleProvider: LLMProvider = {
  name: "google",

  async *streamChat({ messages, model }: StreamChatParams) {
    const lastMessage = messages.at(-1);
    if (!lastMessage) {
      throw new Error("At least one message is required");
    }

    const systemInstruction = getSystemInstruction(messages);
    const genModel = client.getGenerativeModel({
      model,
      ...(systemInstruction ? { systemInstruction } : {}),
    });

    const chat = genModel.startChat({ history: toGeminiHistory(messages) });
    const result = await chat.sendMessageStream(lastMessage.content);

    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) {
        yield { type: "token", content: text };
      }
    }

    const response = await result.response;
    const meta = response.usageMetadata;
    if (meta) {
      yield { type: "usage", usage: buildUsage(model, meta) };
    }
  },
};
