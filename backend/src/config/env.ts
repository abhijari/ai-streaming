import { config } from "dotenv";
import { resolve } from "node:path";
import { z } from "zod";

config({ path: resolve(process.cwd(), "../.env") });
config({ path: resolve(process.cwd(), ".env") });

if (!process.env.OPENAI_API_KEY && process.env.open_ai_api_key) {
  process.env.OPENAI_API_KEY = process.env.open_ai_api_key;
}

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  DEFAULT_USER_ID: z.string().default("demo-user"),
  OPENAI_API_KEY: z.string().optional().default(""),
  GOOGLE_AI_API_KEY: z.string().optional().default(""),
  GROQ_API_KEY: z.string().optional().default(""),
  ANTHROPIC_API_KEY: z.string().optional().default(""),
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),
  DEFAULT_LLM_PROVIDER: z.enum(["groq", "google", "anthropic"]).default("groq"),
  GROQ_MODEL: z.string().default("llama-3.3-70b-versatile"),
  GOOGLE_MODEL: z.string().default("gemini-2.0-flash"),
  ANTHROPIC_MODEL: z.string().default("claude-3-5-haiku-latest"),
});

export const env = envSchema.parse(process.env);
