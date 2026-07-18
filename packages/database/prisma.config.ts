import "dotenv/config";
import { defineConfig } from "prisma/config";

const CONNECT_TIMEOUT_SECONDS = 30;

/** Neon scales to zero after 5 min idle; the default 5s connect timeout times out on cold starts during deploy migrations. */
function withConnectTimeout(url: string): string {
  const parsed = new URL(url);
  parsed.searchParams.set("connect_timeout", String(CONNECT_TIMEOUT_SECONDS));
  return parsed.toString();
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  ...(process.env.DATABASE_URL && {
    datasource: { url: withConnectTimeout(process.env.DATABASE_URL) },
  }),
});
