import Anthropic from "@anthropic-ai/sdk";
import { env } from "../../../config/env.js";
import { calculateCost } from "../pricing.js";
import type { ChatMessage, LLMProvider, StreamChatParams, TokenUsage } from "../types.js";

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

function splitMessages(messages: ChatMessage[]) {
  const system = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n\n");

  const chatMessages = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

  return { system: system || undefined, chatMessages };
}

function buildUsage(model: string, usage: Anthropic.Messages.Usage): TokenUsage {
  const promptTokens = usage.input_tokens ?? 0;
  const completionTokens = usage.output_tokens ?? 0;
  const totalTokens = promptTokens + completionTokens;

  return {
    promptTokens,
    completionTokens,
    totalTokens,
    cost: calculateCost("anthropic", model, promptTokens, completionTokens),
  };
}

export const anthropicProvider: LLMProvider = {
  name: "anthropic",

  async *streamChat({ messages, model }: StreamChatParams) {
    const { system, chatMessages } = splitMessages(messages);

    const stream = client.messages.stream({
      model,
      max_tokens: 4096,
      ...(system ? { system } : {}),
      messages: chatMessages,
    });

    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        yield { type: "token", content: event.delta.text };
      }
    }

    const finalMessage = await stream.finalMessage();
    yield { type: "usage", usage: buildUsage(model, finalMessage.usage) };
  },
};
