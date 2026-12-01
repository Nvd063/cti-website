
import "dotenv/config";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { PrismaClient } from "../../src/generated/prisma/client";

const adminSchema = z.object({
  name: z.string().trim().min(2).max(100),

  email: z
    .string()
    .trim()
    .email()
    .max(191)
    .transform((email) => email.toLowerCase()),

  password: z
    .string()
    .min(16)
    .max(72)
    .refine(
      (value) => Buffer.byteLength(value, "utf8") <= 72
    ),
});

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
      "Unexpected database target. Operation cancelled."
    );
  }

  const result = adminSchema.safeParse({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });

  if (!result.success) {
    throw new Error(
      "Invalid admin credentials. Check your .env file."
    );
  }

  const { name, email, password } = result.data;

  const prisma = new PrismaClient();

  try {
    const existingAdmin = await prisma.adminUser.findUnique({
      where: { email },
    });

    if (existingAdmin) {
      throw new Error(
        "An admin with this email already exists."
      );
    }

    const existingSuperAdmin = await prisma.adminUser.findFirst({
      where: {
        role: "SUPER_ADMIN",
      },
    });

    if (existingSuperAdmin) {
      throw new Error(
        "A Super Admin already exists. Operation cancelled."
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const admin = await prisma.$transaction(async (db) => {
      const createdAdmin = await db.adminUser.create({
        data: {
          name,
          email,
          passwordHash,
          role: "SUPER_ADMIN",
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      await db.activityLog.create({
        data: {
          adminId: createdAdmin.id,
          action: "CREATE",
          entity: "AdminUser",
          entityId: createdAdmin.id,
          description: "Initial Super Admin account created.",
        },
      });

      return createdAdmin;
    });

    console.log("Super Admin created successfully.");
    console.table(admin);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  console.error(
    "Admin creation failed. Check database connectivity, credentials, and existing admin accounts."
  );

  process.exitCode = 1;
});
