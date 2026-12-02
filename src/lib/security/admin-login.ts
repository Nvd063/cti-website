
import "server-only";

import bcrypt from "bcryptjs";
import { createHash, randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2";

import { getDb } from "@/lib/db";
import { securityConfig } from "@/config/security";

interface AdminRow extends RowDataPacket {
  id: string;
  passwordHash: string;
  isActive: number;
}

interface AttemptRow extends RowDataPacket {
  attempts: number;
  locked: number;
  expired: number;
}

export async function verifyAdminCredentials(
  email: string,
  password: string
): Promise<string | null> {
  const config = securityConfig.login;

  const identifier = createHash("sha256")
    .update(email.trim().toLowerCase())
    .digest("hex");

  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();

    await db.execute(
      `INSERT INTO LoginAttempt
        (id, identifier, attempts, windowStart, createdAt, updatedAt)
       VALUES (?, ?, 0, NOW(3), NOW(3), NOW(3))
       ON DUPLICATE KEY UPDATE id = id`,
      [randomUUID(), identifier]
    );

    const [attemptRows] = await db.execute<AttemptRow[]>(
      `SELECT
         attempts,
         COALESCE(lockedUntil > NOW(3), 0) AS locked,
         (
           windowStart <= TIMESTAMPADD(SECOND, ?, NOW(3))
           OR COALESCE(lockedUntil <= NOW(3), 0)
         ) AS expired
       FROM LoginAttempt
       WHERE identifier = ?
       FOR UPDATE`,
      [-(config.windowMs / 1000), identifier]
    );

    const record = attemptRows[0];

    if (record.locked) {
      await db.commit();
      return null;
    }

    const [admins] = await db.execute<AdminRow[]>(
      `SELECT id, passwordHash, isActive
       FROM AdminUser
       WHERE email = ?
       LIMIT 1`,
      [email]
    );

    const admin = admins[0];

    const validPassword = await bcrypt.compare(
      password,
      admin?.passwordHash ??
        "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6Ttx3jKYmA1JkRxVSPjCnlOWmK7K2"
    );

    if (!admin || !admin.isActive || !validPassword) {
      const attempts =
        (record.expired ? 0 : record.attempts) + 1;

      await db.execute(
        `UPDATE LoginAttempt
         SET attempts = ?,
             windowStart = IF(?, NOW(3), windowStart),
             lockedUntil = IF(
               ? >= ?,
               TIMESTAMPADD(SECOND, ?, NOW(3)),
               NULL
             ),
             updatedAt = NOW(3)
         WHERE identifier = ?`,
        [
          attempts,
          record.expired,
          attempts,
          config.maxAttempts,
          config.lockoutMs / 1000,
          identifier,
        ]
      );

      await db.commit();
      return null;
    }

    await db.execute(
      "DELETE FROM LoginAttempt WHERE identifier = ?",
      [identifier]
    );

    await db.execute(
      `UPDATE AdminUser
       SET lastLoginAt = NOW(3), updatedAt = NOW(3)
       WHERE id = ?`,
      [admin.id]
    );

    await db.execute(
      `INSERT INTO ActivityLog
        (id, adminId, action, entity, entityId, description, createdAt)
       VALUES (?, ?, 'LOGIN', 'AdminUser', ?, ?, NOW(3))`,
      [
        randomUUID(),
        admin.id,
        admin.id,
        "Admin logged in successfully.",
      ]
    );

    await db.commit();

    return admin.id;
  } catch (error) {
    await db.rollback();
    throw error;
  } finally {
    db.release();
  }
}
