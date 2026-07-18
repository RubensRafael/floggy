import { z } from 'zod';

export const EnvSchema = z.object({
  PORT: z.coerce.number().positive(),
  NODE_ENV: z.enum(['development', 'production', 'test', 'staging']),
  JWT_SECRET: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  WEB_ORIGIN: z.string().min(1),
  REDIS_URL: z.string().min(1),
});

export type AppEnv = z.infer<typeof EnvSchema>;

// eslint-disable-next-line no-restricted-syntax
export const appEnv: AppEnv = EnvSchema.parse(process.env);
