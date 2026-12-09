import "server-only";

import type { RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db";

export interface MediaRecord {
  id: string;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: string | null;
  folder: string | null;
  storageKey: string | null;
  createdAt: string;
}

interface MediaRow extends RowDataPacket {
  id: string;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: string | null;
  folder: string | null;
  storageKey: string | null;
  createdAt: Date | string;
}

export async function getAdminMedia(): Promise<MediaRecord[]> {
  const db = getDb();

  const [rows] = await db.execute<MediaRow[]>(`
    SELECT
      id,
      filename,
      originalName,
      url,
      mimeType,
      size,
      width,
      height,
      alt,
      folder,
      storageKey,
      createdAt
    FROM MediaAsset
    ORDER BY createdAt DESC
  `);

  return rows.map((row) => ({
    id: row.id,
    filename: row.filename,
    originalName: row.originalName,
    url: row.url,
    mimeType: row.mimeType,
    size: Number(row.size),
    width: row.width === null ? null : Number(row.width),
    height: row.height === null ? null : Number(row.height),
    alt: row.alt,
    folder: row.folder,
    storageKey: row.storageKey,
    createdAt: new Date(row.createdAt).toISOString(),
  }));
}