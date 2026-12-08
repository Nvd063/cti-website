
import "server-only";

import type {
  RowDataPacket,
  PoolConnection,
} from "mysql2/promise";

import { getDb } from "@/lib/db";

import {
  contentSections,
  getContentSection,
} from "@/config/content.config";

import type {
  ContentSection,
} from "@/config/content.config";

export type ContentValue =
  | string
  | number
  | boolean
  | null;

export interface ContentRecord {
  id: string;
  [key: string]: ContentValue;
}

export interface ContentSectionData {
  section: ContentSection;
  records: ContentRecord[];
  unavailable?: boolean;
}

export interface ColumnInfo extends RowDataPacket {
  Field: string;
  Type: string;
  Null: string;
  Default: string | null;
  Extra: string;
}

export async function getTableColumns(
  sectionKey: string,
  connection?: PoolConnection
): Promise<ColumnInfo[]> {
  const section = getContentSection(sectionKey);

  if (!section) {
    throw new Error("Invalid content section.");
  }

  const db = connection ?? getDb();

  const [columns] =
    await db.query<ColumnInfo[]>(
      `SHOW COLUMNS FROM \`${section.table}\``
    );

  return columns;
}

function serializeValue(
  value: unknown
): ContentValue {
  if (value === null || value === undefined) {
    return null;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  return JSON.stringify(value);
}

export async function getAdminContent():
  Promise<ContentSectionData[]> {

  const db = getDb();

  return Promise.all(
    contentSections.map(async (section) => {
      try {
        const columns =
          await getTableColumns(section.key);

        const columnNames = new Set(
          columns.map((column) => column.Field)
        );

        const fields = section.fields.filter(
          (field) => columnNames.has(field.name)
        );

        const selectedColumns = [
          "id",
          ...fields.map((field) => field.name),
        ];

        const order = columnNames.has("sortOrder")
          ? "`sortOrder` ASC, `id` ASC"
          : "`id` ASC";

        const [rows] =
          await db.query<RowDataPacket[]>(`
            SELECT
              ${selectedColumns
                .map((name) => `\`${name}\``)
                .join(", ")}
            FROM \`${section.table}\`
            ORDER BY ${order}
          `);

        const records = rows.map((row) => {
          const record: ContentRecord = {
            id: String(row.id),
          };

          for (const field of fields) {
            const value = row[field.name];

            record[field.name] =
              field.type === "boolean"
                ? Boolean(value)
                : serializeValue(value);
          }

          return record;
        });

        return {
          section: {
            ...section,
            fields,
          },
          records,
        };
      } catch (error) {
        console.error(
          `Unable to load ${section.key}:`,
          error
        );

        return {
          section,
          records: [],
          unavailable: true,
        };
      }
    })
  );
}
