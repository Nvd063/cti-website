
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import type {
  RowDataPacket,
  ResultSetHeader,
  PoolConnection,
} from "mysql2/promise";

import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";

import {
  categorySchema,
  deleteCategorySchema,
} from "@/lib/validations/category";

interface ActionResult {
  success: boolean;
  message: string;
  requiresConfirmation?: boolean;
}

interface CategoryOrderRow extends RowDataPacket {
  id: string;
  name: string;
  sortOrder: number;
}

type CategoryTable =
  | "ProductCategory"
  | "BlogCategory";

// ==========================================
// SLUG GENERATION
// ==========================================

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

// ==========================================
// CACHE REVALIDATION
// ==========================================

function refreshCategories() {
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
  revalidatePath("/admin/blog");
  revalidatePath("/admin");
  revalidatePath("/store");
  revalidatePath("/blog");
}

// ==========================================
// GET AND LOCK CATEGORY ORDER
// ==========================================

async function getOrderedCategories(
  db: PoolConnection,
  table: CategoryTable
) {
  const [categories] =
    await db.execute<CategoryOrderRow[]>(`
      SELECT id, name, sortOrder
      FROM ${table}
      ORDER BY sortOrder ASC, name ASC, id ASC
      FOR UPDATE
    `);

  return categories;
}

// ==========================================
// NORMALIZE CATEGORY ORDER
// ==========================================

async function normalizeCategoryOrder(
  db: PoolConnection,
  table: CategoryTable,
  categories: CategoryOrderRow[],
  skipId?: string
) {
  for (let index = 0; index < categories.length; index++) {
    const category = categories[index];

    const nextOrder = index + 1;

    if (category.id === skipId) {
      continue;
    }

    if (Number(category.sortOrder) === nextOrder) {
      continue;
    }

    await db.execute(
      `UPDATE ${table}
       SET sortOrder = ?,
           updatedAt = NOW(3)
       WHERE id = ?`,
      [nextOrder, category.id]
    );
  }
}

// ==========================================
// CREATE / UPDATE CATEGORY
// ==========================================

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

  const table: CategoryTable =
    data.type === "product"
      ? "ProductCategory"
      : "BlogCategory";

  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();

    const id = data.id || randomUUID();

    // Lock existing categories before modifying order.

    const orderedCategories =
      await getOrderedCategories(db, table);

    const currentCategory =
      orderedCategories.find(
        (category) => category.id === id
      );

    // Verify existing category during editing.

    if (data.id && !currentCategory) {
      await db.rollback();

      return {
        success: false,
        message: "Category not found.",
      };
    }

    // Prevent duplicate category names.

    const [duplicate] =
      await db.execute<RowDataPacket[]>(
        `SELECT id
         FROM ${table}
         WHERE name = ?
         AND id <> ?
         LIMIT 1`,
        [data.name, id]
      );

    if (duplicate.length > 0) {
      await db.rollback();

      return {
        success: false,
        message:
          "A category with this name already exists.",
      };
    }

    // ======================================
    // AUTOMATIC ORDER SHIFTING
    // ======================================

    const otherCategories =
      orderedCategories.filter(
        (category) => category.id !== id
      );

    // Prevent invalid positions beyond the list.

    const targetOrder = Math.max(
      1,
      Math.min(
        data.sortOrder,
        otherCategories.length + 1
      )
    );

    const orderChanged =
      !currentCategory ||
      Number(currentCategory.sortOrder) !==
        targetOrder;

    const occupiedCategories =
      otherCategories.filter(
        (category) =>
          Number(category.sortOrder) ===
          targetOrder
      );

    // Ask for confirmation before shifting.

    if (
      orderChanged &&
      occupiedCategories.length > 0 &&
      !data.confirmShift
    ) {
      await db.rollback();

      const occupiedNames =
        occupiedCategories
          .map((category) => category.name)
          .join(", ");

      return {
        success: false,
        requiresConfirmation: true,
        message:
          `Display position ${targetOrder} is already occupied by "${occupiedNames}".\n\n` +
          "Do you want to place this category at the selected position and automatically adjust the affected categories?",
      };
    }

    // Build the final category sequence.

    const finalOrder = [...otherCategories];

    finalOrder.splice(targetOrder - 1, 0, {
      id,
      name: data.name,
      sortOrder: targetOrder,
    } as CategoryOrderRow);

    // Update affected categories.

    await normalizeCategoryOrder(
      db,
      table,
      finalOrder,
      id
    );

    // ======================================
    // UPDATE EXISTING CATEGORY
    // ======================================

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
            targetOrder,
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
          [
            data.name,
            targetOrder,
            id,
          ]
        );
      }
    }

    // ======================================
    // CREATE NEW CATEGORY
    // ======================================

    else {
      const base =
        slugify(data.name) || "category";

      let slug = base;
      let suffix = 2;

      // Generate a unique slug automatically.

      while (true) {
        const [rows] =
          await db.execute<RowDataPacket[]>(
            `SELECT id
             FROM ${table}
             WHERE slug = ?
             LIMIT 1`,
            [slug]
          );

        if (!rows.length) {
          break;
        }

        slug = `${base}-${suffix++}`;
      }

      if (data.type === "product") {
        await db.execute(
          `INSERT INTO ProductCategory (
            id,
            name,
            slug,
            description,
            status,
            sortOrder,
            createdAt,
            updatedAt
          )
          VALUES (
            ?, ?, ?, ?, ?, ?,
            NOW(3), NOW(3)
          )`,
          [
            id,
            data.name,
            slug,
            data.description || null,
            data.status,
            targetOrder,
          ]
        );
      } else {
        await db.execute(
          `INSERT INTO BlogCategory (
            id,
            name,
            slug,
            sortOrder,
            createdAt,
            updatedAt
          )
          VALUES (
            ?, ?, ?, ?,
            NOW(3), NOW(3)
          )`,
          [
            id,
            data.name,
            slug,
            targetOrder,
          ]
        );
      }
    }

    // ======================================
    // ACTIVITY LOG
    // ======================================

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
        admin.id,
        data.id ? "UPDATE" : "CREATE",
        table,
        id,
        `${
          data.id ? "Updated" : "Created"
        } category: ${data.name} at position ${targetOrder}`,
      ]
    );

    await db.commit();
  } catch (error) {
    await db.rollback();

    console.error(
      "Category save failed:",
      error
    );

    return {
      success: false,
      message:
        "Unable to save category. Please try again.",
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

// ==========================================
// DELETE CATEGORY
// ==========================================


export async function deleteCategoryAction(
  input: unknown
): Promise<ActionResult> {
  const admin = await requireAdmin();

  const parsed = deleteCategorySchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid category information.",
    };
  }

  const { id, type, targetCategoryId } = parsed.data;

  const table: CategoryTable =
    type === "product"
      ? "ProductCategory"
      : "BlogCategory";

  const childTable =
    type === "product" ? "Product" : "BlogPost";

  const itemLabel =
    type === "product" ? "products" : "blog posts";

  const db = await getDb().getConnection();

  let movedCount = 0;

  try {
    await db.beginTransaction();

    // Lock categories before making changes.

    const orderedCategories =
      await getOrderedCategories(db, table);

    const category = orderedCategories.find(
      (item) => item.id === id
    );

    if (!category) {
      await db.rollback();

      return {
        success: false,
        message: "Category not found.",
      };
    }

    // Check linked products or blog posts.

    const [linked] =
      await db.execute<RowDataPacket[]>(
        `SELECT COUNT(*) AS total
         FROM ${childTable}
         WHERE categoryId = ?`,
        [id]
      );

    const linkedCount = Number(
      linked[0]?.total ?? 0
    );

    let targetName = "";

    // Transfer linked items before deletion.

    if (linkedCount > 0) {
      if (!targetCategoryId) {
        await db.rollback();

        return {
          success: false,
          requiresConfirmation: true,
          message:
            `This category contains ${linkedCount} ${itemLabel}. ` +
            "Please select another category before deleting.",
        };
      }

      if (targetCategoryId === id) {
        await db.rollback();

        return {
          success: false,
          message:
            "Please select a different destination category.",
        };
      }

      const targetCategory =
        orderedCategories.find(
          (item) => item.id === targetCategoryId
        );

      if (!targetCategory) {
        await db.rollback();

        return {
          success: false,
          message:
            "Destination category no longer exists.",
        };
      }

      targetName = targetCategory.name;

      // Prevent published products from being
      // moved into an unpublished category.

      if (type === "product") {
        const [targetRows] =
          await db.execute<RowDataPacket[]>(
            `SELECT status
             FROM ProductCategory
             WHERE id = ?
             FOR UPDATE`,
            [targetCategoryId]
          );

        if (
          targetRows[0]?.status !== "PUBLISHED"
        ) {
          await db.rollback();

          return {
            success: false,
            message:
              "Please select a published destination category.",
          };
        }
      }

      const [transferResult] =
        await db.execute<ResultSetHeader>(
          `UPDATE ${childTable}
           SET categoryId = ?,
               updatedAt = NOW(3)
           WHERE categoryId = ?`,
          [targetCategoryId, id]
        );

      movedCount = transferResult.affectedRows;
    }

    // Delete the original category.

    const [result] =
      await db.execute<ResultSetHeader>(
        `DELETE FROM ${table}
         WHERE id = ?`,
        [id]
      );

    if (!result.affectedRows) {
      await db.rollback();

      return {
        success: false,
        message: "Category could not be deleted.",
      };
    }

    // Automatically adjust remaining display orders.

    const remainingCategories =
      orderedCategories.filter(
        (item) => item.id !== id
      );

    await normalizeCategoryOrder(
      db,
      table,
      remainingCategories
    );

    // Record activity.

    const description =
      movedCount > 0
        ? `Deleted category "${category.name}" and moved ${movedCount} ${itemLabel} to "${targetName}".`
        : `Deleted category: ${category.name}`;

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
      VALUES (
        ?, ?, 'DELETE', ?, ?, ?, NOW(3)
      )`,
      [
        randomUUID(),
        admin.id,
        table,
        id,
        description,
      ]
    );

    await db.commit();
  } catch (error) {
    await db.rollback();

    console.error(
      "Category deletion failed:",
      error
    );

    return {
      success: false,
      message:
        "Unable to transfer items and delete category. No changes were saved.",
    };
  } finally {
    db.release();
  }

  refreshCategories();

  return {
    success: true,
    message:
      movedCount > 0
        ? `${movedCount} ${itemLabel} transferred and category deleted successfully.`
        : "Category deleted successfully.",
  };
}

