import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const globalForPrisma = global as unknown as { prisma: PrismaClient };

/** Generous timeout so a cold Neon compute has time to wake before the connection fails. */
const CONNECTION_TIMEOUT_MS = 30_000;

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL!,
      connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    }),
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
