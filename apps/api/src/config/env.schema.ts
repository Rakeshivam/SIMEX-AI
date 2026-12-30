import { z } from "zod";

export const apiEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    API_BASE_PATH: z.string().default("/v1"),
    CORS_ALLOWED_ORIGINS: z.string().default("http://localhost:3000,http://localhost:3001"),
    ENABLE_SWAGGER: z
      .string()
      .optional()
      .transform((v) => v !== "false"),
    DATABASE_URL: z
      .string()
      .min(1)
      .default("postgresql://simex:simex_local_password@localhost:5433/simex_ai?schema=public"),
    REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
    JWT_ACCESS_SECRET: z
      .string()
      .min(32)
      .default("dev_only_replace_with_min_32_char_access_secret_key"),
    JWT_REFRESH_SECRET: z
      .string()
      .min(32)
      .default("dev_only_replace_with_min_32_char_refresh_secret_key"),
    JWT_ACCESS_TTL: z.string().default("15m"),
    JWT_REFRESH_TTL: z.string().default("30d"),
    AI_DEFAULT_PROVIDER: z.enum(["mock", "gemini", "openai", "anthropic"]).default("mock"),
    AI_EMBEDDING_DIMENSIONS: z.coerce.number().int().min(64).max(3072).default(1536),
    AI_DAILY_QUOTA_FREE: z.coerce.number().int().min(1).max(1000).default(20),
    GEMINI_API_KEY: z.string().optional().default(""),
    OPENAI_API_KEY: z.string().optional().default(""),
    ANTHROPIC_API_KEY: z.string().optional().default(""),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production") {
      if (env.JWT_ACCESS_SECRET.includes("replace_with_") || env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["JWT_ACCESS_SECRET"],
          message: "Production requires distinct non-placeholder JWT access and refresh secrets.",
        });
      }
      if (env.JWT_REFRESH_SECRET.includes("replace_with_")) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["JWT_REFRESH_SECRET"],
          message: "Production requires non-placeholder JWT refresh secret.",
        });
      }
    }
  });

export type ApiEnvConfig = z.infer<typeof apiEnvSchema>;

export function validateApiEnv(raw: Record<string, unknown>): ApiEnvConfig {
  return apiEnvSchema.parse(raw);
}
