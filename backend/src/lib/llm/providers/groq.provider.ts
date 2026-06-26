import Groq from "groq-sdk";
import { env } from "../../../config/env.js";
import { calculateCost } from "../pricing.js";
import type { ChatMessage, LLMProvider, StreamChatParams, TokenUsage } from "../types.js";

const client = new Groq({ apiKey: env.GROQ_API_KEY });

function toGroqMessages(messages: ChatMessage[]) {
  return messages.map((m) => ({
    role: m.role as "system" | "user" | "assistant" | "tool",
    content: m.content || "",
    ...(m.tool_call_id ? { tool_call_id: m.tool_call_id } : {}),
    ...(m.tool_calls ? { tool_calls: m.tool_calls } : {}),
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

function getCurrentTime(params: { timezone?: string } = {}): string {
  const now = new Date();
  if (params.timezone) {
    try {
      return now
        .toLocaleString("en-US", {
          timeZone: params.timezone,
          hour12: false,
        })
        .replace(", ", "T") + "Z";
    } catch (e) {
      throw new Error(`Invalid timezone: ${params.timezone}`);
    }
  }
  console.log("Returning current time in UTC:", now.toISOString());
  return now.toISOString();
}

async function executeTool(name: string, args: unknown): Promise<string> {
  if (name !== "get_current_time") {
    throw new Error(`Unsupported tool: ${name}`);
  }

  const parsedArgs = typeof args === "string" ? JSON.parse(args) : args ?? {};
  return getCurrentTime(parsedArgs as { timezone?: string });
}

const tools: any[] = [
  {
    type: 'function',
    function: {
      name: 'get_current_time',
      description: 'Get the current time in ISO format. Optionally accepts a timezone parameter.',
      parameters: {
        type: 'object',
        properties: {
          timezone: {
            type: 'string',
            description: 'IANA timezone identifier (e.g., "America/New_York")',
          },
        },
        required: [],
      },
    },
  },
]

export const groqProvider: LLMProvider = {
  name: "groq",

  async *streamChat({ messages, model }: StreamChatParams) {
    const promptText = messages.map((m) => m.content).join("\n");
    let completionText = "";
    let reportedUsage = false;

    // Only attach tools when there are tools to offer
    const hasTools = Array.isArray(tools) && tools.length > 0;

    const stream = await client.chat.completions.create({
      model,
      messages: toGroqMessages(messages),
      ...(hasTools ? { tools, tool_choice: "auto" } : {}),
      stream: true,
    });

    // Accumulate streamed tool call chunks (arguments arrive piece-by-piece)
    let toolCallName: string | null = null;
    let toolCallArgs = "";
    let toolCalls: any[] = [];

    for await (const event of stream) {
      const choice = (event as any).choices?.[0];
      const delta = choice?.delta;

      // Stream regular text tokens
      if (delta?.content) {
        completionText += delta.content;
        yield { type: "token", content: delta.content };
      }

      // Accumulate tool call chunks
      const deltaToolCalls = delta?.tool_calls;
      if (Array.isArray(deltaToolCalls) && deltaToolCalls.length > 0) {
        const tc = deltaToolCalls[0];
        toolCalls.push(tc);
        console.log("Received tool call chunk:", tc);
        if (tc.function?.name) {
          toolCallName = tc.function.name;
        }
        if (tc.function?.arguments) {
          toolCallArgs += tc.function.arguments;
        }
      }

      // Usage is typically on the final chunk
      const usage = (event as {
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          total_tokens?: number;
        };
      }).usage;
      if (usage) {
        yield {
          type: "usage",
          usage: buildUsage(model, promptText, completionText, usage),
        };
        reportedUsage = true;
      }
    }

    // Only execute tool if a tool call was actually requested
    if (toolCallName) {
      let parsedArgs: unknown = {};
      try {
        parsedArgs = toolCallArgs ? JSON.parse(toolCallArgs) : {};
      } catch {
        console.warn("Failed to parse tool call arguments:", toolCallArgs);
      }

      const toolResult = await executeTool(toolCallName, parsedArgs);
      yield { type: "tool", toolOutput: toolResult, tool_call_id: toolCallName, toolCalls: toolCalls };
    }

    if (!reportedUsage) {
      yield {
        type: "usage",
        usage: buildUsage(model, promptText, completionText),
      };
    }
  },
};
