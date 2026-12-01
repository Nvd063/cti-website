import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { securityConfig } from "@/config/security";
const MAX_ATTEMPTS = securityConfig.login.maxAttempts;
const WINDOW_MS = securityConfig.login.windowMs;
const LOCKOUT_MS = securityConfig.login.lockoutMs;

type LoginVerification = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: "SUPER_ADMIN" | "ADMIN" | "EDITOR";
};

export async function verifyRateLimitedLogin(
  email: string,
  verify: (db: Prisma.TransactionClient) => Promise<LoginVerification | null>,
): Promise<LoginVerification | null> {
  const identifier = createHash("sha256")
    .update(email.trim().toLowerCase())
    .digest("hex");

  return prisma.$transaction(
    async (db) => {
      const createdAt = new Date();

      // Acquire an exclusive database row lock.
      await db.$executeRaw`
        INSERT INTO LoginAttempt (
          id,
          identifier,
          attempts,
          windowStart,
          createdAt,
          updatedAt
        )
        VALUES (
          ${randomUUID()},
          ${identifier},
          0,
          ${createdAt},
          ${createdAt},
          ${createdAt}
        )
        ON DUPLICATE KEY UPDATE id = id
      `;

      const record = await db.loginAttempt.findUniqueOrThrow({
        where: { identifier },
      });

      const now = new Date();

      if (record.lockedUntil && record.lockedUntil.getTime() > now.getTime()) {
        return null;
      }

      const expiredWindow =
        now.getTime() - record.windowStart.getTime() >= WINDOW_MS;

      const expiredLock =
        record.lockedUntil !== null &&
        record.lockedUntil.getTime() <= now.getTime();

      const resetWindow = expiredWindow || expiredLock;

      const previousAttempts = resetWindow ? 0 : record.attempts;

      const windowStart = resetWindow ? now : record.windowStart;

      const admin = await verify(db);

      // Reset counters after successful authentication.
      if (admin) {
        await db.loginAttempt.delete({
          where: { identifier },
        });

        return admin;
      }

      const attempts = previousAttempts + 1;

      const lockedUntil =
        attempts >= MAX_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS) : null;

      await db.loginAttempt.update({
        where: { identifier },
        data: {
          attempts,
          windowStart,
          lockedUntil,
        },
      });

      return null;
    },
    {
      maxWait: 5000,
      timeout: 15000,
    },
  );
}
