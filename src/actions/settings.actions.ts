"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";

import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";

import {
  isSettingKey,
  settingsSchemas,
} from "@/lib/validations/settings";

export async function saveSettingAction(
  key: unknown,
  value: unknown
): Promise<{
  success: boolean;
  message: string;
}> {
  const admin = await requireAdmin([
    "SUPER_ADMIN",
    "ADMIN",
  ]);

  if (!isSettingKey(key)) {
    return {
      success: false,
      message: "Invalid setting.",
    };
  }

  const parsed = settingsSchemas[key].safeParse(value);

  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message ||
        "Invalid settings.",
    };
  }

  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();

    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT id, value
       FROM SiteSetting
       WHERE \`key\` = ?
       FOR UPDATE`,
      [key]
    );

    let data: unknown = parsed.data;

    if (
      rows.length &&
      !Array.isArray(data) &&
      typeof data === "object" &&
      data !== null
    ) {
      const existing =
        typeof rows[0].value === "string"
          ? JSON.parse(rows[0].value)
          : rows[0].value;

      data = {
        ...existing,
        ...data,
      };
    }

    const group =
      key.startsWith("company.info")
        ? "general"
        : key.startsWith("company.contact")
          ? "contact"
          : key.split(".")[0];

    await db.execute(
      `INSERT INTO SiteSetting (
        id, \`key\`, value, \`group\`,
        createdAt, updatedAt
      )
      VALUES (?, ?, ?, ?, NOW(3), NOW(3))
      ON DUPLICATE KEY UPDATE
        value = VALUES(value),
        updatedAt = NOW(3)`,
      [
        randomUUID(),
        key,
        JSON.stringify(data),
        group,
      ]
    );

    // Keep both existing WhatsApp settings synchronized.

    if (key === "company.contact") {
      const contact =
        settingsSchemas["company.contact"].parse(data);

      await db.execute(
        `INSERT INTO SiteSetting (
          id, \`key\`, value, \`group\`,
          createdAt, updatedAt
        )
        VALUES (?, 'contact.whatsapp', ?, 'contact',
          NOW(3), NOW(3))
        ON DUPLICATE KEY UPDATE
          value = VALUES(value),
          updatedAt = NOW(3)`,
        [
          randomUUID(),
          JSON.stringify(contact.whatsapp),
        ]
      );
    }

    await db.execute(
      `INSERT INTO ActivityLog (
        id, adminId, action, entity,
        entityId, description, createdAt
      )
      VALUES (?, ?, 'UPDATE', 'SiteSetting',
        ?, ?, NOW(3))`,
      [
        randomUUID(),
        admin.id,
        key,
        `Updated website setting: ${key}`,
      ]
    );

    await db.commit();
  } catch (error) {
    await db.rollback();

    console.error("Settings save failed:", error);

    return {
      success: false,
      message: "Unable to save settings.",
    };
  } finally {
    db.release();
  }

  updateTag("website-settings");

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");

  return {
    success: true,
    message: "Settings saved successfully.",
  };
}