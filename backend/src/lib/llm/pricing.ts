import type { ProviderName } from "./types.js";

type ModelPricing = {
  inputPer1M: number;
  outputPer1M: number;
};

const PRICING: Record<string, ModelPricing> = {
  "llama-3.3-70b-versatile": { inputPer1M: 0.59, outputPer1M: 0.79 },
  "llama-3.1-8b-instant": { inputPer1M: 0.05, outputPer1M: 0.08 },
  "gemini-2.0-flash": { inputPer1M: 0.1, outputPer1M: 0.4 },
  "gemini-2.5-flash": { inputPer1M: 0.15, outputPer1M: 0.6 },
  "claude-3-5-haiku-latest": { inputPer1M: 0.8, outputPer1M: 4.0 },
  "claude-3-5-sonnet-latest": { inputPer1M: 3.0, outputPer1M: 15.0 },
};

const DEFAULT_PRICING: Record<ProviderName, ModelPricing> = {
  groq: { inputPer1M: 0.59, outputPer1M: 0.79 },
  google: { inputPer1M: 0.1, outputPer1M: 0.4 },
  anthropic: { inputPer1M: 0.8, outputPer1M: 4.0 },
};

export function calculateCost(
  provider: ProviderName,
  model: string,
  promptTokens: number,
  completionTokens: number,
): number {
  const rates = PRICING[model] ?? DEFAULT_PRICING[provider];
  const inputCost = (promptTokens / 1_000_000) * rates.inputPer1M;
  const outputCost = (completionTokens / 1_000_000) * rates.outputPer1M;
  return Number((inputCost + outputCost).toFixed(6));
}
