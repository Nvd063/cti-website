"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import type { RowDataPacket, ResultSetHeader } from "mysql2";

import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";
import { productSchema } from "@/lib/validations/product";

type ActionResult = {
  success: boolean;
  message: string;
};

function refreshProducts() {
  updateTag("public-products");

  revalidatePath("/admin/products");
  revalidatePath("/admin/categories");
  revalidatePath("/admin");
  revalidatePath("/store");
  revalidatePath("/");
}

export async function saveProductAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const result = productSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      message:
        result.error.issues[0]?.message ?? "Invalid product information.",
    };
  }

  const data = result.data;
  const id = data.id || randomUUID();

  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();
    if (data.image.startsWith("/api/media/")) {
      const mediaId = data.image.slice("/api/media/".length);

      const [media] = await db.execute<RowDataPacket[]>(
        "SELECT id FROM MediaFile WHERE id = ? LIMIT 1",
        [mediaId],
      );

      if (!media.length) {
        await db.rollback();

        return {
          success: false,
          message: "Uploaded product image does not exist.",
        };
      }
    }

    const [categories] = await db.execute<RowDataPacket[]>(
      `SELECT id, status
       FROM ProductCategory
       WHERE id = ?
       FOR UPDATE`,
      [data.categoryId],
    );

    if (!categories.length) {
      await db.rollback();

      return {
        success: false,
        message: "Selected category does not exist.",
      };
    }

    if (data.status === "PUBLISHED" && categories[0].status !== "PUBLISHED") {
      await db.rollback();

      return {
        success: false,
        message: "Publish the selected category first.",
      };
    }

    const values = [
      data.name,
      data.slug,
      data.description,
      data.shortDescription,
      data.categoryId,
      data.brand || null,
      data.model || null,
      data.sku || null,
      data.image,
      data.price,
      data.showPrice ? 1 : 0,
      data.featured ? 1 : 0,
      data.status,
      data.sortOrder,
      data.whatsappMessage || null,
      data.seoTitle || null,
      data.seoDescription || null,
    ];

    if (data.id) {
      const [existing] = await db.execute<RowDataPacket[]>(
        "SELECT id FROM Product WHERE id = ? FOR UPDATE",
        [id],
      );

      if (!existing.length) {
        await db.rollback();

        return {
          success: false,
          message: "Product not found.",
        };
      }

      await db.execute(
        `UPDATE Product SET
          name = ?,
          slug = ?,
          description = ?,
          shortDescription = ?,
          categoryId = ?,
          brand = ?,
          model = ?,
          sku = ?,
          image = ?,
          price = ?,
          showPrice = ?,
          featured = ?,
          status = ?,
          sortOrder = ?,
          whatsappMessage = ?,
          seoTitle = ?,
          seoDescription = ?,
          updatedAt = NOW(3)
         WHERE id = ?`,
        [...values, id],
      );
    } else {
      await db.execute(
        `INSERT INTO Product (
          id, name, slug, description,
          shortDescription, categoryId,
          brand, model, sku, image,
          price, showPrice, featured,
          status, sortOrder, whatsappMessage,
          seoTitle, seoDescription,
          currency, createdAt, updatedAt
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?,
          'PKR', NOW(3), NOW(3)
        )`,
        [id, ...values],
      );
    }

    await db.execute(
      `INSERT INTO ActivityLog (
        id, adminId, action, entity,
        entityId, description, createdAt
      ) VALUES (?, ?, ?, 'Product', ?, ?, NOW(3))`,
      [
        randomUUID(),
        admin.id,
        data.id ? "UPDATE" : "CREATE",
        id,
        `${data.id ? "Updated" : "Created"} product: ${data.name}`,
      ],
    );

    await db.commit();
  } catch (error) {
    await db.rollback();

    const code = (error as { code?: string }).code;

    if (code === "ER_DUP_ENTRY") {
      return {
        success: false,
        message: "Product slug or SKU already exists.",
      };
    }

    console.error("Product save failed:", code);

    return {
      success: false,
      message: "Unable to save product.",
    };
  } finally {
    db.release();
  }

  refreshProducts();

  return {
    success: true,
    message: data.id
      ? "Product updated successfully."
      : "Product created successfully.",
  };
}

export async function deleteProductAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin(["SUPER_ADMIN", "ADMIN"]);

  if (typeof id !== "string" || !id || id.length > 191) {
    return {
      success: false,
      message: "Invalid product ID.",
    };
  }

  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();

    const [rows] = await db.execute<RowDataPacket[]>(
      "SELECT name FROM Product WHERE id = ? FOR UPDATE",
      [id],
    );

    if (!rows.length) {
      await db.rollback();

      return {
        success: false,
        message: "Product not found.",
      };
    }

    const [result] = await db.execute<ResultSetHeader>(
      "DELETE FROM Product WHERE id = ?",
      [id],
    );

    if (result.affectedRows !== 1) {
      await db.rollback();

      return {
        success: false,
        message: "Product could not be deleted.",
      };
    }

    await db.execute(
      `INSERT INTO ActivityLog (
        id, adminId, action, entity,
        entityId, description, createdAt
      ) VALUES (?, ?, 'DELETE', 'Product', ?, ?, NOW(3))`,
      [randomUUID(), admin.id, id, `Deleted product: ${rows[0].name}`],
    );

    await db.commit();
  } catch {
    await db.rollback();

    return {
      success: false,
      message: "Unable to delete product.",
    };
  } finally {
    db.release();
  }

  refreshProducts();

  return {
    success: true,
    message: "Product deleted successfully.",
  };
}
