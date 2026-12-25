import { z } from "zod";

const optionalNonEmpty = z
  .string()
  .optional()
  .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined));

const envSchema = z.object({
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_HOST: z.string().default("0.0.0.0"),
  API_CORS_ORIGIN: z.string().default("http://localhost:3000"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_PUBLISHABLE_KEY: optionalNonEmpty,
  SUPABASE_SECRET_KEY: optionalNonEmpty,

  // AI Providers (Server-side only)
  GROQ_API_KEY: optionalNonEmpty,
  GROQ_MODEL: z.string().default("qwen/qwen3.8-27b"),
  GEMINI_API_KEY: optionalNonEmpty,
  GEMINI_MODEL: z.string().default("gemini-3.5-flash-lite"),
  OPENROUTER_API_KEY: optionalNonEmpty,
  OPENROUTER_MODEL: z.string().default("openrouter/auto"),

  // Routing & Cost Safety
  AI_PROVIDER_ORDER: z.string().default("groq,gemini,openrouter,mock"),
  AI_DAILY_BUDGET_USD: z.coerce.number().min(0).default(1),
});

export type ApiEnv = z.infer<typeof envSchema>;

export function loadEnv(): ApiEnv {
  return envSchema.parse(process.env);
}
