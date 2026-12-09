import "server-only";

import type { RowDataPacket } from "mysql2/promise";

import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";

export interface ActivityLogItem {
  id: string;
  adminId: string | null;
  adminName: string | null;
  adminEmail: string | null;
  adminRole: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  description: string | null;
  createdAt: string;
}

interface ActivityLogRow extends RowDataPacket {
  id: string;
  adminId: string | null;
  adminName: string | null;
  adminEmail: string | null;
  adminRole: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  description: string | null;
  createdAt: Date | string;
}

interface CountRow extends RowDataPacket {
  total: number;
}

interface FilterRow extends RowDataPacket {
  value: string;
}

interface ActivityFilters {
  search?: string;
  action?: string;
  entity?: string;
  page?: number;
}

export async function getActivityLogs(
  filters: ActivityFilters = {}
) {
  await requireAdmin(["SUPER_ADMIN"]);

  const db = getDb();

  const limit = 20;

  const requestedPage = Math.max(
    1,
    Math.min(
      100000,
      Math.floor(Number(filters.page) || 1)
    )
  );

  const search = filters.search?.trim().slice(0, 150);
  const action = filters.action?.trim().slice(0, 80);
  const entity = filters.entity?.trim().slice(0, 80);

  const conditions: string[] = [];
  const params: string[] = [];

  if (search) {
    conditions.push(`
      (
        u.name LIKE ?
        OR u.email LIKE ?
        OR l.action LIKE ?
        OR l.entity LIKE ?
        OR l.description LIKE ?
        OR l.entityId LIKE ?
      )
    `);

    const term = `%${search}%`;

    params.push(
      term,
      term,
      term,
      term,
      term,
      term
    );
  }

  if (action) {
    conditions.push("l.action = ?");
    params.push(action);
  }

  if (entity) {
    conditions.push("l.entity = ?");
    params.push(entity);
  }

  const where = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const [countRows] = await db.execute<CountRow[]>(
    `
      SELECT COUNT(*) AS total
      FROM ActivityLog l
      LEFT JOIN AdminUser u ON u.id = l.adminId
      ${where}
    `,
    params
  );

  const total = Number(countRows[0]?.total || 0);

  const totalPages = Math.max(
    1,
    Math.ceil(total / limit)
  );

  const page = Math.min(
    requestedPage,
    totalPages
  );

  const offset = (page - 1) * limit;

  const [
    [rows],
    [actionRows],
    [entityRows],
    [allCountRows],
  ] = await Promise.all([
    db.execute<ActivityLogRow[]>(
      `
        SELECT
          l.id,
          l.adminId,
          u.name AS adminName,
          u.email AS adminEmail,
          u.role AS adminRole,
          l.action,
          l.entity,
          l.entityId,
          l.description,
          l.createdAt
        FROM ActivityLog l
        LEFT JOIN AdminUser u
          ON u.id = l.adminId
        ${where}
        ORDER BY l.createdAt DESC, l.id DESC
        LIMIT ${limit}
        OFFSET ${offset}
      `,
      params
    ),

    db.execute<FilterRow[]>(
      `
        SELECT DISTINCT action AS value
        FROM ActivityLog
        ORDER BY action ASC
      `
    ),

    db.execute<FilterRow[]>(
      `
        SELECT DISTINCT entity AS value
        FROM ActivityLog
        ORDER BY entity ASC
      `
    ),

    db.execute<CountRow[]>(
      `
        SELECT COUNT(*) AS total
        FROM ActivityLog
      `
    ),
  ]);

  const logs: ActivityLogItem[] = rows.map(
    (row) => ({
      id: row.id,
      adminId: row.adminId,
      adminName: row.adminName,
      adminEmail: row.adminEmail,
      adminRole: row.adminRole,
      action: row.action,
      entity: row.entity,
      entityId: row.entityId,
      description: row.description,
      createdAt: new Date(
        row.createdAt
      ).toISOString(),
    })
  );

  return {
    logs,
    total,
    page,
    limit,
    totalPages,
    allTotal: Number(
      allCountRows[0]?.total || 0
    ),
    actions: actionRows.map((row) => row.value),
    entities: entityRows.map((row) => row.value),
  };
}

export type ActivityLogsResult = Awaited<
  ReturnType<typeof getActivityLogs>
>;