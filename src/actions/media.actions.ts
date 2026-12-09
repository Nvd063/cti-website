"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import type {
  RowDataPacket,
  PoolConnection,
} from "mysql2/promise";

import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";

import {
  updateMediaSchema,
  deleteMediaSchema,
} from "@/lib/validations/media";

interface ActionResult {
  success: boolean;
  message: string;
}

interface MediaRow extends RowDataPacket {
  id: string;
  url: string;
  filename: string;
  storageKey: string | null;
}

interface ColumnRow extends RowDataPacket {
  TABLE_NAME: string;
  COLUMN_NAME: string;
}

function quoteIdentifier(value: string) {
  return `\`${value.replace(/`/g, "``")}\``;
}

async function findMediaUsage(
  db: PoolConnection,
  url: string
): Promise<string[]> {
  const [columns] = await db.execute<ColumnRow[]>(`
    SELECT TABLE_NAME, COLUMN_NAME
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND DATA_TYPE IN (
        'varchar',
        'char',
        'text',
        'tinytext',
        'mediumtext',
        'longtext',
        'json'
      )
      AND TABLE_NAME IN (
        'Product',
        'ProductCategory',
        'Service',
        'Solution',
        'BlogPost',
        'BlogCategory',
        'HeroSlide',
        'PageContent',
        'CompanyStat',
        'CompanyPrinciple',
        'TeamMember',
        'PartnerBrand',
        'Certification',
        'PortfolioProject',
        'ContactOffice',
        'ContactChannel',
        'SiteSetting',
        'AdminUser'
      )
  `);

  const grouped = new Map<string, string[]>();

  for (const column of columns) {
    const existing =
      grouped.get(column.TABLE_NAME) ?? [];

    existing.push(column.COLUMN_NAME);

    grouped.set(column.TABLE_NAME, existing);
  }

  const usedIn: string[] = [];

  for (const [table, fields] of grouped) {
    const conditions = fields.map(
      (field) =>
        `LOCATE(?, CAST(${quoteIdentifier(field)} AS CHAR)) > 0`
    );

    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT 1
       FROM ${quoteIdentifier(table)}
       WHERE ${conditions.join(" OR ")}
       LIMIT 1`,
      fields.map(() => url)
    );

    if (rows.length > 0) {
      usedIn.push(table);
    }
  }

  return usedIn;
}

// UPDATE IMAGE ALT TEXT

export async function updateMediaAction(
  input: unknown
): Promise<ActionResult> {
  const admin = await requireAdmin();

  const parsed = updateMediaSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid media information.",
    };
  }

  const { id, alt } = parsed.data;
  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();

    const [rows] = await db.execute<MediaRow[]>(
      `SELECT id, filename
       FROM MediaAsset
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (!rows.length) {
      await db.rollback();

      return {
        success: false,
        message: "Image not found.",
      };
    }

    await db.execute(
      `UPDATE MediaAsset
       SET alt = ?, updatedAt = NOW(3)
       WHERE id = ?`,
      [alt || null, id]
    );

    await db.execute(
      `INSERT INTO ActivityLog (
        id,
        adminId,
        action,
        entity,
        entityId,
        description,
        createdAt
      )
      VALUES (?, ?, 'UPDATE', 'MediaAsset', ?, ?, NOW(3))`,
      [
        randomUUID(),
        admin.id,
        id,
        `Updated image alt text: ${rows[0].filename}`,
      ]
    );

    await db.commit();
  } catch (error) {
    await db.rollback();

    console.error("Media update failed:", error);

    return {
      success: false,
      message: "Unable to update image.",
    };
  } finally {
    db.release();
  }

  revalidatePath("/admin/media");

  return {
    success: true,
    message: "Image information updated.",
  };
}

// CHECK SAFE DELETION

export async function deleteMediaAction(
  input: unknown
): Promise<ActionResult> {
  await requireAdmin();

  const parsed = deleteMediaSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid image.",
    };
  }

  const db = await getDb().getConnection();

  try {
    const [rows] = await db.execute<MediaRow[]>(
      `SELECT id, url, filename, storageKey
       FROM MediaAsset
       WHERE id = ?
       LIMIT 1`,
      [parsed.data.id]
    );

    const media = rows[0];

    if (!media) {
      return {
        success: false,
        message: "Image not found.",
      };
    }

    if (!media.url) {
      return {
        success: false,
        message: "Invalid stored image URL.",
      };
    }

    const usedIn = await findMediaUsage(
      db,
      media.url
    );

    if (usedIn.length > 0) {
      return {
        success: false,
        message:
          "This image is currently used in: " +
          usedIn.join(", ") +
          ". Replace or remove its references first.",
      };
    }

    // Permanent deletion remains disabled until the
    // existing MediaFile storage mapping is verified.

    return {
      success: false,
      message:
        "No database references found. Permanent deletion is disabled until storage verification is complete.",
    };
  } catch (error) {
    console.error("Media usage check failed:", error);

    return {
      success: false,
      message: "Unable to verify image usage.",
    };
  } finally {
    db.release();
  }
}