import "server-only";

import fs from "node:fs/promises";
import path from "node:path";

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
  source: "static" | "uploaded";
  protected: boolean;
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

const imageTypes: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".jfif": "image/jpeg",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".bmp": "image/bmp",
};

const publicDirectory = path.join(
  process.cwd(),
  "public"
);

const imagesDirectory = path.join(
  publicDirectory,
  "images"
);

// SCAN EXISTING WEBSITE IMAGES

async function scanImages(
  directory: string
): Promise<MediaRecord[]> {
  const records: MediaRecord[] = [];

  const entries = await fs.readdir(directory, {
    withFileTypes: true,
  });

  for (const entry of entries) {
    const fullPath = path.join(
      directory,
      entry.name
    );

    if (entry.isSymbolicLink()) continue;

    if (entry.isDirectory()) {
      records.push(
        ...(await scanImages(fullPath))
      );

      continue;
    }

    if (!entry.isFile()) continue;

    const extension = path
      .extname(entry.name)
      .toLowerCase();

    const mimeType = imageTypes[extension];

    if (!mimeType) continue;

    const stats = await fs.stat(fullPath);

    const relativePath = path
      .relative(publicDirectory, fullPath)
      .split(path.sep)
      .join("/");

    const url =
      "/" +
      relativePath
        .split("/")
        .map(encodeURIComponent)
        .join("/");

    const relativeFolder = path
      .relative(
        imagesDirectory,
        path.dirname(fullPath)
      )
      .split(path.sep)
      .join("/");

    records.push({
      id: `static:${relativePath}`,
      filename: entry.name,
      originalName: entry.name,
      url,
      mimeType,
      size: stats.size,
      width: null,
      height: null,
      alt: null,
      folder: relativeFolder || "General",
      storageKey: null,
      createdAt: stats.mtime.toISOString(),
      source: "static",
      protected: true,
    });
  }

  return records;
}

// DATABASE UPLOADED IMAGES

async function getUploadedMedia(): Promise<
  MediaRecord[]
> {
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
    WHERE mimeType LIKE 'image/%'
    ORDER BY createdAt DESC
  `);

  return rows.map((row) => ({
    id: row.id,
    filename: row.filename,
    originalName: row.originalName,
    url: row.url,
    mimeType: row.mimeType,
    size: Number(row.size),
    width:
      row.width === null
        ? null
        : Number(row.width),
    height:
      row.height === null
        ? null
        : Number(row.height),
    alt: row.alt,
    folder: row.folder || "Uploads",
    storageKey: row.storageKey,
    createdAt: new Date(
      row.createdAt
    ).toISOString(),
    source: "uploaded",
    protected: false,
  }));
}

// NORMALIZE IMAGE URL

function normalizeUrl(url: string) {
  try {
    return decodeURIComponent(url.trim());
  } catch {
    return url.trim();
  }
}

// UNIFIED MEDIA LIBRARY

export async function getAdminMedia(): Promise<
  MediaRecord[]
> {
  const [staticMedia, uploadedMedia] =
    await Promise.all([
      scanImages(imagesDirectory),
      getUploadedMedia(),
    ]);

  const unique = new Map<string, MediaRecord>();

  for (const item of uploadedMedia) {
    unique.set(normalizeUrl(item.url), item);
  }

  // Static files retain deletion protection,
  // even if their paths exist in MediaAsset.

  for (const item of staticMedia) {
    const key = normalizeUrl(item.url);
    const existing = unique.get(key);

    unique.set(key, {
      ...item,
      alt: existing?.alt ?? item.alt,
      width: existing?.width ?? item.width,
      height: existing?.height ?? item.height,
    });
  }

  return Array.from(unique.values()).sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime()
  );
}