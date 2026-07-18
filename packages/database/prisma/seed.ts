import "dotenv/config";
import { prisma } from "../src/client";

/** Minimal seed: one demo user with a couple of notes. Password is "password". */
async function main() {
  const email = "demo@example.com";
  // bcrypt hash of "password" (cost 10)
  const passwordHash =
    "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      passwordHash,
      notes: {
        create: [
          { title: "First note", body: "Welcome to fullstack-repo." },
          { title: "Second note", body: "Edit or delete me." },
        ],
      },
    },
  });

  console.log(`Seeded user ${user.email}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
