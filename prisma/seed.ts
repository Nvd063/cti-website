
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";

import { seedProducts } from "./seeds/products.seed";
import { seedServices } from "./seeds/services.seed";
import { seedBlogs } from "./seeds/blogs.seed";
import { seedAbout } from "./seeds/about.seed";
import { seedContact } from "./seeds/contact.seed";

import { seedHome } from "./seeds/home.seed";
import { seedSettings } from "./seeds/settings.seed";

async function main() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing.");
  }

  const target = new URL(databaseUrl);

  if (
    target.protocol !== "mysql:" ||
    target.hostname !== "srv2067.hstgr.io" ||
    target.pathname !== "/u703622036_cti_v2"
  ) {
    throw new Error(
      "Unexpected database target. Seeding cancelled."
    );
  }

  const prisma = new PrismaClient();

  try {
    console.log("Starting CTI database seeding...");

    await prisma.$transaction(
      async (db) => {
        await seedProducts(db);
        await seedServices(db);
        await seedBlogs(db);
        await seedAbout(db);
        await seedContact(db);

        await seedHome(db);
        await seedSettings(db);
      },
      {
        maxWait: 15000,
        timeout: 180000,
      }
    );

    console.log(
      "Database seeding completed successfully."
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Database seeding failed:", error);
  process.exitCode = 1;
});
