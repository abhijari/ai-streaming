import Groq from "groq-sdk";
import { env } from "../../../config/env.js";
import { calculateCost } from "../pricing.js";
import type { ChatMessage, LLMProvider, StreamChatParams, TokenUsage } from "../types.js";

const client = new Groq({ apiKey: env.GROQ_API_KEY });

function toGroqMessages(messages: ChatMessage[]) {
  return messages.map((m) => ({
    role: m.role as "system" | "user" | "assistant",
    content: m.content,
  }));
}

function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

function buildUsage(
  model: string,
  promptText: string,
  completionText: string,
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number },
): TokenUsage {
  const promptTokens = usage?.prompt_tokens ?? estimateTokens(promptText);
  const completionTokens = usage?.completion_tokens ?? estimateTokens(completionText);
  const totalTokens = usage?.total_tokens ?? promptTokens + completionTokens;

  return {
    promptTokens,
    completionTokens,
    totalTokens,
    cost: calculateCost("groq", model, promptTokens, completionTokens),
  };
}

export const groqProvider: LLMProvider = {
  name: "groq",

  async *streamChat({ messages, model }: StreamChatParams) {
    const promptText = messages.map((m) => m.content).join("\n");
    let completionText = "";
    let reportedUsage = false;

    const stream = await client.chat.completions.create({
      model,
      messages: toGroqMessages(messages),
      stream: true,
    });

    for await (const event of stream) {
      const content = event.choices[0]?.delta?.content;
      if (content) {
        completionText += content;
        yield { type: "token", content };
      }

      const usage = (event as { usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number } }).usage;
      if (usage) {
        yield { type: "usage", usage: buildUsage(model, promptText, completionText, usage) };
        reportedUsage = true;
      }
    }

    if (!reportedUsage) {
      yield { type: "usage", usage: buildUsage(model, promptText, completionText) };
    }
  },
};
