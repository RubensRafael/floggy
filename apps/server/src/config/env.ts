import { z } from 'zod';

export const EnvSchema = z
  .object({
    PORT: z.coerce.number().positive(),
    NODE_ENV: z.enum(['development', 'production', 'test']),
    REDIS_URL: z.string().min(1),
    DASHBOARD_PASSWORD: z.string().min(1),
    SESSION_SECRET: z.string().min(16),
    // Comma-separated list of allowed origins. Unset = CORS stays disabled
    // (default: blocked, same-origin only).
    CORS_ORIGINS: z.string().optional(),
  })
  .transform((env) => ({
    ...env,
    isDevelopment: env.NODE_ENV === 'development',
    isTesting: env.NODE_ENV === 'test',
    corsOrigins: env.CORS_ORIGINS
      ? env.CORS_ORIGINS.split(',')
          .map((origin) => origin.trim())
          .filter(Boolean)
      : [],
  }));

export type AppEnv = z.infer<typeof EnvSchema>;

// eslint-disable-next-line no-restricted-syntax
export const appEnv: AppEnv = EnvSchema.parse(process.env);
