
import "server-only";

import type { RowDataPacket } from "mysql2";
import { getDb } from "@/lib/db";

export type CategoryType = "product" | "blog";

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: "DRAFT" | "PUBLISHED" | null;
  sortOrder: number;
  itemCount: number;
}

interface CategoryRow
  extends RowDataPacket, CategoryRecord {}

export async function getAdminCategories() {
  const db = getDb();

  const [products, blogs] = await Promise.all([
    db.execute<CategoryRow[]>(`
      SELECT
        c.id,
        c.name,
        c.slug,
        c.description,
        c.status,
        c.sortOrder,
        COUNT(p.id) AS itemCount
      FROM ProductCategory c
      LEFT JOIN Product p ON p.categoryId = c.id
      GROUP BY
        c.id, c.name, c.slug,
        c.description, c.status, c.sortOrder
      ORDER BY c.sortOrder ASC, c.name ASC
    `),

    db.execute<CategoryRow[]>(`
      SELECT
        c.id,
        c.name,
        c.slug,
        NULL AS description,
        NULL AS status,
        c.sortOrder,
        COUNT(b.id) AS itemCount
      FROM BlogCategory c
      LEFT JOIN BlogPost b ON b.categoryId = c.id
      GROUP BY
        c.id, c.name, c.slug, c.sortOrder
      ORDER BY c.sortOrder ASC, c.name ASC
    `),
  ]);

  function serialize(rows: CategoryRow[]): CategoryRecord[] {
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      status: row.status,
      sortOrder: Number(row.sortOrder),
      itemCount: Number(row.itemCount),
    }));
  }

  return {
    productCategories: serialize(products[0]),
    blogCategories: serialize(blogs[0]),
  };
}
