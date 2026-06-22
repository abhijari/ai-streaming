import { API_V1 } from "./config";
import type {
  ProviderName,
  SseDoneEvent,
  SseErrorEvent,
  SseTokenEvent,
} from "@/types/chat";

export type StreamChatOptions = {
  provider?: ProviderName;
  model?: string;
};

export type StreamChatHandlers = {
  onStart?: (conversationId: string) => void;
  onToken?: (payload: SseTokenEvent) => void;
  onDone?: (payload: SseDoneEvent) => void;
  onError?: (payload: SseErrorEvent) => void;
};

function parseSseBlock(block: string): { event: string; data: string } | null {
  const lines = block.trim().split("\n");
  if (!lines.length) return null;

  let event = "message";
  const dataLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith("event:")) {
      event = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  if (!dataLines.length) return null;
  return { event, data: dataLines.join("\n") };
}

export async function streamChat(
  conversationId: string,
  message: string,
  handlers: StreamChatHandlers,
  signal?: AbortSignal,
  options: StreamChatOptions = {},
): Promise<void> {
  const res = await fetch(`${API_V1}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify({
      conversationId,
      message,
      ...(options.provider ? { provider: options.provider } : {}),
      ...(options.model ? { model: options.model } : {}),
    }),
    signal,
  });

  if (!res.ok) {
    let errMessage = `Chat request failed (${res.status})`;
    try {
      const json = await res.json();
      errMessage = json?.error?.message ?? errMessage;
    } catch {
      /* ignore */
    }
    handlers.onError?.({ message: errMessage });
    throw new Error(errMessage);
  }

  if (!res.body) {
    throw new Error("No response body for SSE stream");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";

    for (const block of blocks) {
      const parsed = parseSseBlock(block);
      if (!parsed) continue;

      let payload: unknown;
      try {
        payload = JSON.parse(parsed.data);
      } catch {
        payload = parsed.data;
      }

      switch (parsed.event) {
        case "start":
          handlers.onStart?.(
            (payload as { conversationId: string }).conversationId ?? conversationId,
          );
          break;
        case "token":
          handlers.onToken?.(payload as SseTokenEvent);
          break;
        case "done":
          handlers.onDone?.(payload as SseDoneEvent);
          break;
        case "error":
          handlers.onError?.(payload as SseErrorEvent);
          break;
      }
    }
  }
}
