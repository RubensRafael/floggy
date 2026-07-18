import { z } from 'zod';

export const EnvSchema = z.object({
  PORT: z.coerce.number().positive(),
  NODE_ENV: z.enum(['development', 'production', 'test', 'staging']),
  REDIS_URL: z.string().min(1),
});

export type AppEnv = z.infer<typeof EnvSchema>;

// eslint-disable-next-line no-restricted-syntax
export const appEnv: AppEnv = EnvSchema.parse(process.env);
