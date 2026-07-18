import { z } from "zod";

export const EnvSchema = z.object({
  NEXT_PUBLIC_APP_ENV: z.enum(["development", "production", "test", "staging"]),
  NEXT_PUBLIC_API_URL: z.url(),
});

export const validateEnv = () => EnvSchema.safeParse(process.env);

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace NodeJS {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface ProcessEnv extends z.infer<typeof EnvSchema> {}
  }
}
