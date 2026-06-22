import { env } from "../../config/env.js";
import { AppError } from "../../middleware/error-handler.js";
import { anthropicProvider } from "./providers/anthropic.provider.js";
import { googleProvider } from "./providers/google.provider.js";
import { groqProvider } from "./providers/groq.provider.js";
import type { LLMProvider, ProviderInfo, ProviderName } from "./types.js";
import { PROVIDER_NAMES } from "./types.js";

const providers: Record<ProviderName, LLMProvider> = {
  groq: groqProvider,
  google: googleProvider,
  anthropic: anthropicProvider,
};

export const PROVIDER_CATALOG: ProviderInfo[] = [
  {
    name: "groq",
    label: "Groq",
    defaultModel: env.GROQ_MODEL,
    models: [env.GROQ_MODEL, "llama-3.1-8b-instant"],
  },
  {
    name: "google",
    label: "Gemini",
    defaultModel: env.GOOGLE_MODEL,
    models: [env.GOOGLE_MODEL, "gemini-2.5-flash"],
  },
  {
    name: "anthropic",
    label: "Claude",
    defaultModel: env.ANTHROPIC_MODEL,
    models: [env.ANTHROPIC_MODEL, "claude-3-5-sonnet-latest"],
  },
];

const apiKeyChecks: Record<ProviderName, () => boolean> = {
  groq: () => Boolean(env.GROQ_API_KEY),
  google: () => Boolean(env.GOOGLE_AI_API_KEY),
  anthropic: () => Boolean(env.ANTHROPIC_API_KEY),
};

export function isProviderConfigured(name: ProviderName): boolean {
  return apiKeyChecks[name]();
}

export function getConfiguredProviders(): ProviderInfo[] {
  return PROVIDER_CATALOG.filter((provider) => isProviderConfigured(provider.name));
}

export function getDefaultProvider(): ProviderName {
  if (isProviderConfigured(env.DEFAULT_LLM_PROVIDER)) {
    return env.DEFAULT_LLM_PROVIDER;
  }

  const configured = getConfiguredProviders()[0];
  if (!configured) {
    throw new AppError(
      503,
      "No LLM providers are configured. Set at least one provider API key.",
      "NO_LLM_PROVIDER",
    );
  }

  return configured.name;
}

export function resolveProvider(name?: ProviderName): ProviderName {
  const provider = name ?? getDefaultProvider();

  if (!PROVIDER_NAMES.includes(provider)) {
    throw new AppError(400, `Unsupported provider: ${provider}`, "INVALID_PROVIDER");
  }

  if (!isProviderConfigured(provider)) {
    throw new AppError(
      503,
      `Provider "${provider}" is not configured`,
      "PROVIDER_NOT_CONFIGURED",
    );
  }

  return provider;
}

export function getProvider(name: ProviderName): LLMProvider {
  resolveProvider(name);
  return providers[name];
}

export function resolveModel(provider: ProviderName, model?: string): string {
  const catalog = PROVIDER_CATALOG.find((entry) => entry.name === provider);
  const resolved = model ?? catalog?.defaultModel;

  if (!resolved) {
    throw new AppError(400, `No default model for provider "${provider}"`, "INVALID_MODEL");
  }

  if (model && catalog && !catalog.models.includes(model)) {
    throw new AppError(
      400,
      `Model "${model}" is not allowed for provider "${provider}"`,
      "INVALID_MODEL",
    );
  }

  return resolved;
}
