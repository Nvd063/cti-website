
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import type {
  RowDataPacket,
  ResultSetHeader,
} from "mysql2";

import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";

import {
  categorySchema,
  deleteCategorySchema,
} from "@/lib/validations/category";

interface ActionResult {
  success: boolean;
  message: string;
}

interface ExistingCategory extends RowDataPacket {
  id: string;
  slug: string;
}

function slugify(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

function refreshCategories() {
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
  revalidatePath("/admin/blog");
  revalidatePath("/admin");
  revalidatePath("/store");
  revalidatePath("/blog");
}

export async function saveCategoryAction(
  input: unknown
): Promise<ActionResult> {
  const admin = await requireAdmin();

  const parsed = categorySchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message ||
        "Invalid category information.",
    };
  }

  const data = parsed.data;

  const table =
    data.type === "product"
      ? "ProductCategory"
      : "BlogCategory";

  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();

    const id = data.id || randomUUID();

    if (data.id) {
      const [existing] =
        await db.execute<ExistingCategory[]>(
          `SELECT id, slug FROM ${table}
           WHERE id = ? FOR UPDATE`,
          [data.id]
        );

      if (!existing.length) {
        await db.rollback();

        return {
          success: false,
          message: "Category not found.",
        };
      }
    }

    const [duplicate] =
      await db.execute<RowDataPacket[]>(
        `SELECT id FROM ${table}
         WHERE name = ? AND id <> ?
         LIMIT 1`,
        [data.name, id]
      );

    if (duplicate.length) {
      await db.rollback();

      return {
        success: false,
        message:
          "A category with this name already exists.",
      };
    }

    if (data.id) {
      if (data.type === "product") {
        await db.execute(
          `UPDATE ProductCategory
           SET name = ?,
               description = ?,
               status = ?,
               sortOrder = ?,
               updatedAt = NOW(3)
           WHERE id = ?`,
          [
            data.name,
            data.description || null,
            data.status,
            data.sortOrder,
            id,
          ]
        );
      } else {
        await db.execute(
          `UPDATE BlogCategory
           SET name = ?,
               sortOrder = ?,
               updatedAt = NOW(3)
           WHERE id = ?`,
          [data.name, data.sortOrder, id]
        );
      }
    } else {
      const base =
        slugify(data.name) || "category";

      let slug = base;
      let suffix = 2;

      while (true) {
        const [rows] =
          await db.execute<RowDataPacket[]>(
            `SELECT id FROM ${table}
             WHERE slug = ? LIMIT 1`,
            [slug]
          );

        if (!rows.length) break;

        slug = `${base}-${suffix++}`;
      }

      if (data.type === "product") {
        await db.execute(
          `INSERT INTO ProductCategory (
            id, name, slug, description,
            status, sortOrder, createdAt, updatedAt
          ) VALUES (?, ?, ?, ?, ?, ?, NOW(3), NOW(3))`,
          [
            id,
            data.name,
            slug,
            data.description || null,
            data.status,
            data.sortOrder,
          ]
        );
      } else {
        await db.execute(
          `INSERT INTO BlogCategory (
            id, name, slug, sortOrder,
            createdAt, updatedAt
          ) VALUES (?, ?, ?, ?, NOW(3), NOW(3))`,
          [id, data.name, slug, data.sortOrder]
        );
      }
    }

    await db.execute(
      `INSERT INTO ActivityLog (
        id, adminId, action, entity,
        entityId, description, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, NOW(3))`,
      [
        randomUUID(),
        admin.id,
        data.id ? "UPDATE" : "CREATE",
        table,
        id,
        `${data.id ? "Updated" : "Created"} category: ${data.name}`,
      ]
    );

    await db.commit();
  } catch (error) {
    await db.rollback();

    console.error("Category save failed:", error);

    return {
      success: false,
      message:
        "Unable to save category. Check for duplicate names and try again.",
    };
  } finally {
    db.release();
  }

  refreshCategories();

  return {
    success: true,
    message: data.id
      ? "Category updated successfully."
      : "Category created successfully.",
  };
}

export async function deleteCategoryAction(
  input: unknown
): Promise<ActionResult> {
  const admin = await requireAdmin();

  const parsed =
    deleteCategorySchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid category.",
    };
  }

  const { id, type } = parsed.data;

  const table =
    type === "product"
      ? "ProductCategory"
      : "BlogCategory";

  const childTable =
    type === "product" ? "Product" : "BlogPost";

  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();

    const [category] =
      await db.execute<RowDataPacket[]>(
        `SELECT id, name FROM ${table}
         WHERE id = ? FOR UPDATE`,
        [id]
      );

    if (!category.length) {
      await db.rollback();

      return {
        success: false,
        message: "Category not found.",
      };
    }

    const [linked] =
      await db.execute<RowDataPacket[]>(
        `SELECT COUNT(*) AS total
         FROM ${childTable}
         WHERE categoryId = ?`,
        [id]
      );

    if (Number(linked[0]?.total ?? 0) > 0) {
      await db.rollback();

      return {
        success: false,
        message:
          "Move the linked products or blog posts to another category before deleting.",
      };
    }

    const [result] =
      await db.execute<ResultSetHeader>(
        `DELETE FROM ${table} WHERE id = ?`,
        [id]
      );

    if (!result.affectedRows) {
      await db.rollback();

      return {
        success: false,
        message: "Category not found.",
      };
    }

    await db.execute(
      `INSERT INTO ActivityLog (
        id, adminId, action, entity,
        entityId, description, createdAt
      ) VALUES (?, ?, 'DELETE', ?, ?, ?, NOW(3))`,
      [
        randomUUID(),
        admin.id,
        table,
        id,
        `Deleted category: ${category[0].name}`,
      ]
    );

    await db.commit();
  } catch (error) {
    await db.rollback();

    console.error("Category deletion failed:", error);

    return {
      success: false,
      message:
        "Unable to delete category. It may still contain linked items.",
    };
  } finally {
    db.release();
  }

  refreshCategories();

  return {
    success: true,
    message: "Category deleted successfully.",
  };
}
