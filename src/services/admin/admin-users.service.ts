import "server-only";

import type { RowDataPacket } from "mysql2/promise";

import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";

export type AdminRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "EDITOR";

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

interface AdminRow extends RowDataPacket {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: number;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export async function getAdminUsers() {
  const currentAdmin = await requireAdmin([
    "SUPER_ADMIN",
  ]);

  const [rows] = await getDb().execute<AdminRow[]>(
    `
      SELECT
        id,
        name,
        email,
        role,
        isActive,
        lastLoginAt,
        createdAt
      FROM AdminUser
      ORDER BY
        CASE role
          WHEN 'SUPER_ADMIN' THEN 1
          WHEN 'ADMIN' THEN 2
          ELSE 3
        END,
        createdAt ASC
    `
  );

  const users: AdminUserItem[] = rows.map(
    (row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      isActive: Boolean(row.isActive),
      lastLoginAt: row.lastLoginAt
        ? new Date(row.lastLoginAt).toISOString()
        : null,
      createdAt: new Date(
        row.createdAt
      ).toISOString(),
    })
  );

  return {
    users,
    currentAdminId: currentAdmin.id,
  };
}