import { z } from "zod";

export const apiEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_BASE_PATH: z.string().default("/v1"),
  CORS_ALLOWED_ORIGINS: z.string().default("http://localhost:3000,http://localhost:3001"),
  ENABLE_SWAGGER: z
    .string()
    .optional()
    .transform((v) => v !== "false"),
  DATABASE_URL: z.string().min(1).default("postgresql://simex:simex_local_password@localhost:5433/simex_ai?schema=public"),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
});

export type ApiEnvConfig = z.infer<typeof apiEnvSchema>;

export function validateApiEnv(raw: Record<string, unknown>): ApiEnvConfig {
  return apiEnvSchema.parse(raw);
}
