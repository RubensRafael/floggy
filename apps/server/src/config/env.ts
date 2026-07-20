import { z } from 'zod';

export const EnvSchema = z
  .object({
    PORT: z.coerce.number().positive(),
    NODE_ENV: z.enum(['development', 'production', 'test']),
    REDIS_URL: z.string().min(1),
    DASHBOARD_PASSWORD: z.string().min(1),
    SESSION_SECRET: z.string().min(16),
  })
  .transform((env) => ({
    ...env,
    isDevelopment: env.NODE_ENV === 'development',
    isTesting: env.NODE_ENV === 'test',
    isDeploy: env.NODE_ENV === 'production',
  }));

export type AppEnv = z.infer<typeof EnvSchema>;

// eslint-disable-next-line no-restricted-syntax
export const appEnv: AppEnv = EnvSchema.parse(process.env);
