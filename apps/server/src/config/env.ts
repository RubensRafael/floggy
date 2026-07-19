import { z } from 'zod';

export const EnvSchema = z
  .object({
    PORT: z.coerce.number().positive(),
    NODE_ENV: z.enum(['development', 'production', 'test', 'staging']),
    REDIS_URL: z.string().min(1),
    DASHBOARD_PASSWORD: z.string().min(1),
    SESSION_SECRET: z.string().min(16),
  })
  .transform((env) => ({
    ...env,
    isDevelopment: env.NODE_ENV === 'development',
    isTesting: env.NODE_ENV === 'test',
    // staging is served over HTTPS the same way production is (same nginx/certbot
    // setup in docker-compose.vps.yml) — both count as a real deploy.
    isDeploy: env.NODE_ENV === 'production' || env.NODE_ENV === 'staging',
  }));

export type AppEnv = z.infer<typeof EnvSchema>;

// eslint-disable-next-line no-restricted-syntax
export const appEnv: AppEnv = EnvSchema.parse(process.env);
