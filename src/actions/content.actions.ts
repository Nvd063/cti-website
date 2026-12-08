"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";

import type {
  PoolConnection,
  RowDataPacket,
} from "mysql2/promise";

import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";
import { getContentSection } from "@/config/content.config";
import { getTableColumns } from "@/services/admin/content.service";

interface ActionResult {
  success: boolean;
  message: string;
  requiresConfirmation?: boolean;
}

interface OrderRow extends RowDataPacket {
  id: string;
  sortOrder: number;
}

const saveSchema = z.object({
  sectionKey: z.string().min(1).max(50),
  id: z.string().min(1).max(191).optional(),
  values: z.record(
    z.string(),
    z.union([
      z.string().max(200000),
      z.number().finite(),
      z.boolean(),
      z.null(),
    ])
  ),
  confirmShift: z.boolean().default(false),
});

const deleteSchema = z.object({
  sectionKey: z.string().min(1).max(50),
  id: z.string().min(1).max(191),
});

// CACHE REVALIDATION

function refreshContent() {
  updateTag("website-content");

  revalidatePath("/admin/content");
  revalidatePath("/admin");
  revalidatePath("/", "layout");
}

// SLUG GENERATION

function slugify(value: string) {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 140) || "item"
  );
}

async function generateSlug(
  db: PoolConnection,
  table: string,
  name: string
) {
  const base = slugify(name);

  let slug = base;
  let suffix = 2;

  while (true) {
    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT id FROM \`${table}\`
       WHERE slug = ? LIMIT 1`,
      [slug]
    );

    if (!rows.length) return slug;

    slug = `${base}-${suffix++}`;
  }
}

// URL VALIDATION

function validLink(value: string) {
  if (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\")
  ) {
    return true;
  }

  try {
    const url = new URL(value);

    return [
      "https:",
      "http:",
      "mailto:",
      "tel:",
    ].includes(url.protocol);
  } catch {
    return false;
  }
}

// DISPLAY ORDER

async function normalizeOrder(
  db: PoolConnection,
  table: string,
  rows: OrderRow[],
  hasUpdatedAt: boolean,
  skipId?: string
) {
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];

    if (
      row.id === skipId ||
      Number(row.sortOrder) === i + 1
    ) {
      continue;
    }

    await db.execute(
      `UPDATE \`${table}\`
       SET sortOrder = ?
       ${hasUpdatedAt ? ", updatedAt = NOW(3)" : ""}
       WHERE id = ?`,
      [i + 1, row.id]
    );
  }
}

// ACTIVITY LOGGING

async function activityLog(
  db: PoolConnection,
  adminId: string,
  action: string,
  entity: string,
  entityId: string,
  description: string
) {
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
    VALUES (?, ?, ?, ?, ?, ?, NOW(3))`,
    [
      randomUUID(),
      adminId,
      action,
      entity,
      entityId,
      description,
    ]
  );
}

// CREATE / UPDATE CONTENT

export async function saveContentAction(
  input: unknown
): Promise<ActionResult> {
  const admin = await requireAdmin();

  const parsed = saveSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid content information.",
    };
  }

  const data = parsed.data;
  const section = getContentSection(data.sectionKey);

  if (!section) {
    return {
      success: false,
      message: "Invalid content section.",
    };
  }

  if (section.key === "pages" && !data.id) {
    return {
      success: false,
      message: "New structural sections require developer configuration.",
    };
  }

  const table = section.table;
  const id = data.id ?? randomUUID();

  const db = await getDb().getConnection();

  try {
    const columns = await getTableColumns(
      section.key,
      db
    );

    const columnMap = new Map(
      columns.map((column) => [
        column.Field,
        column,
      ])
    );

    const hasOrder = columnMap.has("sortOrder");
    const hasUpdatedAt = columnMap.has("updatedAt");

    const values: Record<
      string,
      string | number | null
    > = {};

    for (const field of section.fields) {
      const column = columnMap.get(field.name);

      if (!column) continue;

      // Preserve structural page identifiers.

      if (
        data.id &&
        section.key === "pages" &&
        ["page", "section"].includes(field.name)
      ) {
        continue;
      }

      const raw = data.values[field.name];

      if (raw === undefined) {
        if (!data.id && field.required) {
          return {
            success: false,
            message: `${field.label} is required.`,
          };
        }

        continue;
      }

      if (field.type === "boolean") {
        if (typeof raw !== "boolean") {
          return {
            success: false,
            message: `Invalid ${field.label}.`,
          };
        }

        values[field.name] = raw ? 1 : 0;
        continue;
      }

      if (field.type === "number") {
        const number = Number(raw);

        if (
          !Number.isInteger(number) ||
          number < 1 ||
          number > 99999
        ) {
          return {
            success: false,
            message: `Invalid ${field.label}.`,
          };
        }

        values[field.name] = number;
        continue;
      }

      const value = String(raw ?? "").trim();

      if (field.required && !value) {
        return {
          success: false,
          message: `${field.label} is required.`,
        };
      }

      if (
        field.type === "image" &&
        value &&
        (
          !/^\/(?:images|api\/media)\//.test(value) ||
          value.includes("..") ||
          value.includes("\\")
        )
      ) {
        return {
          success: false,
          message: "Invalid image path.",
        };
      }

      if (
        field.type === "url" &&
        value &&
        !validLink(value)
      ) {
        return {
          success: false,
          message: `Invalid ${field.label}.`,
        };
      }

      if (field.type === "json") {
        if (raw === null && column.Null === "YES") {
          values[field.name] = null;
          continue;
        }

        try {
          values[field.name] = JSON.stringify(
            JSON.parse(value || "{}")
          );
        } catch {
          return {
            success: false,
            message: "Invalid advanced section data.",
          };
        }

        continue;
      }

      const maxLength = column.Type.match(
        /^(?:varchar|char)\((\d+)\)/i
      );

      if (
        maxLength &&
        value.length > Number(maxLength[1])
      ) {
        return {
          success: false,
          message: `${field.label} is too long.`,
        };
      }

      const enumMatch = column.Type.match(
        /^enum\((.*)\)$/i
      );

      if (enumMatch) {
        const allowed = [
          ...enumMatch[1].matchAll(/'([^']*)'/g),
        ].map((match) => match[1]);

        if (!allowed.includes(value)) {
          return {
            success: false,
            message: `Invalid ${field.label}. Allowed: ${allowed.join(", ")}`,
          };
        }
      }

      values[field.name] =
        !value && column.Null === "YES"
          ? null
          : value;
    }

    await db.beginTransaction();

    const [existing] = await db.execute<RowDataPacket[]>(
      `SELECT id FROM \`${table}\`
       ORDER BY id ASC
       FOR UPDATE`
    );

    if (
      data.id &&
      !existing.some((row) => row.id === id)
    ) {
      await db.rollback();

      return {
        success: false,
        message: "Content record not found.",
      };
    }

    // AUTOMATIC DISPLAY ORDER

    if (hasOrder) {
      const [rows] = await db.execute<OrderRow[]>(
        `SELECT id, sortOrder
         FROM \`${table}\`
         ORDER BY sortOrder ASC, id ASC
         FOR UPDATE`
      );

      const current = rows.find(
        (row) => row.id === id
      );

      const others = rows.filter(
        (row) => row.id !== id
      );

      const requested = Number(
        values.sortOrder ??
        current?.sortOrder ??
        others.length + 1
      );

      const position = Math.max(
        1,
        Math.min(requested, others.length + 1)
      );

      const occupied = others.some(
        (row) => Number(row.sortOrder) === position
      );

      const changed =
        !current ||
        Number(current.sortOrder) !== position;

      if (
        changed &&
        occupied &&
        !data.confirmShift
      ) {
        await db.rollback();

        return {
          success: false,
          requiresConfirmation: true,
          message:
            `Display position ${position} is already occupied. ` +
            "Automatically adjust the affected records?",
        };
      }

      others.splice(position - 1, 0, {
        id,
        sortOrder: position,
      } as OrderRow);

      await normalizeOrder(
        db,
        table,
        others,
        hasUpdatedAt,
        id
      );

      values.sortOrder = position;
    }

    // GENERATE SLUG FOR NEW RECORDS

    if (!data.id && columnMap.has("slug")) {
      values.slug = await generateSlug(
        db,
        table,
        String(
          values.name ??
          values.title ??
          "item"
        )
      );
    }

    // UPDATE EXISTING RECORD

    if (data.id) {
      const keys = Object.keys(values);

      if (!keys.length) {
        await db.rollback();

        return {
          success: false,
          message: "No changes to save.",
        };
      }

      await db.execute(
        `UPDATE \`${table}\`
         SET
           ${keys
             .map((key) => `\`${key}\` = ?`)
             .join(", ")}
           ${hasUpdatedAt
             ? ", updatedAt = NOW(3)"
             : ""}
         WHERE id = ?`,
        [
          ...keys.map((key) => values[key]),
          id,
        ]
      );
    } else {
      // CREATE NEW RECORD

      const missing = columns.filter(
        (column) =>
          column.Null === "NO" &&
          column.Default === null &&
          !column.Extra.includes("auto_increment") &&
          !["id", "createdAt", "updatedAt"].includes(
            column.Field
          ) &&
          values[column.Field] === undefined
      );

      if (missing.length) {
        await db.rollback();

        return {
          success: false,
          message:
            "Additional required fields: " +
            missing
              .map((column) => column.Field)
              .join(", "),
        };
      }

      const keys = Object.keys(values);

      const insertColumns = [
        "`id`",
        ...keys.map((key) => `\`${key}\``),
      ];

      const placeholders = [
        "?",
        ...keys.map(() => "?"),
      ];

      if (columnMap.has("createdAt")) {
        insertColumns.push("`createdAt`");
        placeholders.push("NOW(3)");
      }

      if (hasUpdatedAt) {
        insertColumns.push("`updatedAt`");
        placeholders.push("NOW(3)");
      }

      await db.execute(
        `INSERT INTO \`${table}\`
         (${insertColumns.join(", ")})
         VALUES (${placeholders.join(", ")})`,
        [
          id,
          ...keys.map((key) => values[key]),
        ]
      );
    }

    await activityLog(
      db,
      admin.id,
      data.id ? "UPDATE" : "CREATE",
      table,
      id,
      `${data.id ? "Updated" : "Created"} ${section.label}`
    );

    await db.commit();
  } catch (error) {
    await db.rollback();

    console.error("Content save failed:", error);

    return {
      success: false,
      message: "Unable to save content.",
    };
  } finally {
    db.release();
  }

  refreshContent();

  return {
    success: true,
    message: data.id
      ? "Content updated successfully."
      : "Content created successfully.",
  };
}

// DELETE CONTENT

export async function deleteContentAction(
  input: unknown
): Promise<ActionResult> {
  const admin = await requireAdmin();

  const parsed = deleteSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid content record.",
    };
  }

  const { sectionKey, id } = parsed.data;
  const section = getContentSection(sectionKey);

  if (!section) {
    return {
      success: false,
      message: "Invalid content section.",
    };
  }

  if (sectionKey === "pages") {
    return {
      success: false,
      message:
        "Website sections cannot be deleted. Disable visibility instead.",
    };
  }

  const table = section.table;
  const db = await getDb().getConnection();

  try {
    const columns = await getTableColumns(
      sectionKey,
      db
    );

    const names = new Set(
      columns.map((column) => column.Field)
    );

    await db.beginTransaction();

    const [existing] = await db.execute<RowDataPacket[]>(
      `SELECT id FROM \`${table}\`
       ORDER BY id ASC
       FOR UPDATE`
    );

    if (!existing.some((row) => row.id === id)) {
      await db.rollback();

      return {
        success: false,
        message: "Content record not found.",
      };
    }

    await db.execute(
      `DELETE FROM \`${table}\`
       WHERE id = ?`,
      [id]
    );

    if (names.has("sortOrder")) {
      const [rows] = await db.execute<OrderRow[]>(
        `SELECT id, sortOrder
         FROM \`${table}\`
         ORDER BY sortOrder ASC, id ASC
         FOR UPDATE`
      );

      await normalizeOrder(
        db,
        table,
        rows,
        names.has("updatedAt")
      );
    }

    await activityLog(
      db,
      admin.id,
      "DELETE",
      table,
      id,
      `Deleted content from ${section.label}`
    );

    await db.commit();
  } catch (error) {
    await db.rollback();

    console.error("Content deletion failed:", error);

    return {
      success: false,
      message: "Unable to delete content.",
    };
  } finally {
    db.release();
  }

  refreshContent();

  return {
    success: true,
    message: "Content deleted successfully.",
  };
}