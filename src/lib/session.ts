import "server-only";

import { randomBytes, createHash } from "node:crypto";
import { cookies } from "next/headers";
import type { RowDataPacket } from "mysql2";

import { getDb } from "@/lib/db";
import { securityConfig } from "@/config/security";

const config = securityConfig.session;

export type AdminRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "EDITOR";

interface AdminSessionRow extends RowDataPacket {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: AdminRole;
  isActive: number | boolean;
}

function hashToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

async function getSessionToken() {
  const cookieStore = await cookies();

  return cookieStore.get(config.cookieName)?.value;
}

// CREATE SESSION

export async function createSession(adminId: string) {
  const db = getDb();
  const cookieStore = await cookies();

  const previousToken = await getSessionToken();

  if (previousToken) {
    await db.execute(
      "DELETE FROM AdminSession WHERE tokenHash = ?",
      [hashToken(previousToken)]
    );
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);

  await db.execute(
    `INSERT INTO AdminSession
      (tokenHash, adminId, expiresAt, lastActivityAt)
     VALUES (
       ?, ?,
       TIMESTAMPADD(SECOND, ?, NOW(3)),
       NOW(3)
     )`,
    [tokenHash, adminId, config.maxAge]
  );

  cookieStore.set(config.cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: config.maxAge,
  });
}

// VERIFY SESSION

export async function getSessionAdmin() {
  const token = await getSessionToken();

  if (!token) return null;

  const db = getDb();

  const [rows] = await db.execute<AdminSessionRow[]>(
    `SELECT
       a.id,
       a.name,
       a.email,
       a.image,
       a.role,
       a.isActive
     FROM AdminSession s
     INNER JOIN AdminUser a
       ON a.id = s.adminId
     WHERE s.tokenHash = ?
       AND s.expiresAt > NOW(3)
       AND s.lastActivityAt >
           TIMESTAMPADD(SECOND, ?, NOW(3))
       AND a.isActive = 1
     LIMIT 1`,
    [
      hashToken(token),
      -(config.idleTimeoutMs / 1000),
    ]
  );

  return rows[0] ?? null;
}

// UPDATE SESSION ACTIVITY

export async function refreshSessionActivity() {
  const token = await getSessionToken();

  if (!token) return false;

  const db = getDb();

  await db.execute(
    `UPDATE AdminSession s
     INNER JOIN AdminUser a
       ON a.id = s.adminId
     SET s.lastActivityAt = NOW(3)
     WHERE s.tokenHash = ?
       AND s.expiresAt > NOW(3)
       AND s.lastActivityAt >
           TIMESTAMPADD(SECOND, ?, NOW(3))
       AND a.isActive = 1`,
    [
      hashToken(token),
      -(config.idleTimeoutMs / 1000),
    ]
  );

  return Boolean(await getSessionAdmin());
}

// DESTROY SESSION

export async function destroySession() {
  const token = await getSessionToken();
  const cookieStore = await cookies();

  if (token) {
    await getDb().execute(
      "DELETE FROM AdminSession WHERE tokenHash = ?",
      [hashToken(token)]
    );
  }

  cookieStore.delete(config.cookieName);
}