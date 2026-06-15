import type { Response } from "express";

export type SseEvent = {
  event?: string;
  data: unknown;
  id?: string;
  retry?: number;
};

export function initSse(res: Response): void {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();
}

export function sendSseEvent(res: Response, payload: SseEvent): void {
  if (payload.event) {
    res.write(`event: ${payload.event}\n`);
  }
  if (payload.id) {
    res.write(`id: ${payload.id}\n`);
  }
  if (payload.retry !== undefined) {
    res.write(`retry: ${payload.retry}\n`);
  }
  const data =
    typeof payload.data === "string" ? payload.data : JSON.stringify(payload.data);
  const lines = data.split("\n");
  for (const line of lines) {
    res.write(`data: ${line}\n`);
  }
  res.write("\n");

  const flush = (res as Response & { flush?: () => void }).flush;
  flush?.call(res);
}

export function endSse(res: Response): void {
  res.end();
}
