
import "server-only";

import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { securityConfig } from "@/config/security";

const IDENTIFIER = "global:admin-login";

export async function allowGlobalLoginAttempt(): Promise<boolean> {
  const { globalMaxAttempts, globalWindowMs } =
    securityConfig.login;

  return prisma.$transaction(async (db) => {
    const createdAt = new Date();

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
        ${IDENTIFIER},
        0,
        ${createdAt},
        ${createdAt},
        ${createdAt}
      )
      ON DUPLICATE KEY UPDATE id = id
    `;

    const record = await db.loginAttempt.findUniqueOrThrow({
      where: {
        identifier: IDENTIFIER,
      },
    });

    const now = new Date();

    const expired =
      now.getTime() - record.windowStart.getTime() >=
      globalWindowMs;

    const attempts = expired ? 0 : record.attempts;

    if (attempts >= globalMaxAttempts) {
      return false;
    }

    await db.loginAttempt.update({
      where: {
        identifier: IDENTIFIER,
      },
      data: {
        attempts: attempts + 1,
        windowStart: expired ? now : record.windowStart,
      },
    });

    return true;
  });
}

