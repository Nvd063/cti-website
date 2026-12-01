
import "server-only";

import { prisma } from "@/lib/prisma";
import { securityConfig } from "@/config/security";

export async function cleanupExpiredLoginAttempts() {
  const now = new Date();

  const cutoff = new Date(
    now.getTime() - securityConfig.login.retentionMs
  );

  const result = await prisma.loginAttempt.deleteMany({
    where: {
      identifier: {
        not: "global:admin-login",
      },

      updatedAt: {
        lt: cutoff,
      },

      OR: [
        {
          lockedUntil: null,
        },
        {
          lockedUntil: {
            lte: now,
          },
        },
      ],
    },
  });

  return result.count;
}
