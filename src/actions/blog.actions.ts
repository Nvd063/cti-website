
"use server";

import { randomUUID } from "node:crypto";

import {
  revalidatePath,
  updateTag,
} from "next/cache";

import type {
  RowDataPacket,
  PoolConnection,
} from "mysql2/promise";

import { getDb } from "@/lib/db";

import { requireAdmin } from "@/lib/permissions";

import {
  blogSchema,
  deleteBlogSchema,
} from "@/lib/validations/blog";

interface ActionResult {
  success: boolean;
  message: string;
  requiresConfirmation?: boolean;
}

interface BlogOrderRow extends RowDataPacket {
  id: string;
  title: string;
  sortOrder: number;
}

function refreshBlogs() {
  updateTag("public-blogs");

  revalidatePath("/admin/blog");
  revalidatePath("/admin/categories");
  revalidatePath("/admin");
  revalidatePath("/blog");
  revalidatePath("/blog/[slug]", "page");
  revalidatePath("/");
}

function slugify(value: string) {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 140) || "blog-post"
  );
}

async function generateUniqueSlug(
  db: PoolConnection,
  title: string
) {
  const base = slugify(title);

  let slug = base;
  let suffix = 2;

  while (true) {
    const [rows] = await db.execute<RowDataPacket[]>(
      "SELECT id FROM BlogPost WHERE slug = ? LIMIT 1",
      [slug]
    );

    if (!rows.length) return slug;

    slug = `${base}-${suffix++}`;
  }
}

async function getOrderedBlogs(db: PoolConnection) {
  const [rows] = await db.execute<BlogOrderRow[]>(`
    SELECT id, title, sortOrder
    FROM BlogPost
    ORDER BY sortOrder ASC, createdAt DESC, id ASC
    FOR UPDATE
  `);

  return rows;
}

async function normalizeOrder(
  db: PoolConnection,
  rows: BlogOrderRow[],
  skipId?: string
) {
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];

    if (
      row.id === skipId ||
      Number(row.sortOrder) === index + 1
    ) {
      continue;
    }

    await db.execute(
      `UPDATE BlogPost
       SET sortOrder = ?, updatedAt = NOW(3)
       WHERE id = ?`,
      [index + 1, row.id]
    );
  }
}

async function logActivity(
  db: PoolConnection,
  adminId: string,
  action: string,
  id: string,
  description: string
) {
  await db.execute(
    `INSERT INTO ActivityLog (
      id, adminId, action, entity,
      entityId, description, createdAt
    )
    VALUES (?, ?, ?, 'BlogPost', ?, ?, NOW(3))`,
    [
      randomUUID(),
      adminId,
      action,
      id,
      description,
    ]
  );
}

// CREATE / UPDATE BLOG

export async function saveBlogAction(
  input: unknown
): Promise<ActionResult> {
  const admin = await requireAdmin();

  const parsed = blogSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message ||
        "Invalid blog information.",
    };
  }

  const data = parsed.data;
  const id = data.id ?? randomUUID();

  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();

    // Validate and lock the selected category.

    const [category] = await db.execute<RowDataPacket[]>(
      `SELECT id FROM BlogCategory
       WHERE id = ? FOR UPDATE`,
      [data.categoryId]
    );

    if (!category.length) {
      await db.rollback();

      return {
        success: false,
        message: "Selected blog category does not exist.",
      };
    }

    const rows = await getOrderedBlogs(db);

    const current = rows.find(
      (row) => row.id === id
    );

    if (data.id && !current) {
      await db.rollback();

      return {
        success: false,
        message: "Blog post not found.",
      };
    }

    const others = rows.filter(
      (row) => row.id !== id
    );

    const position = Math.max(
      1,
      Math.min(
        data.sortOrder,
        others.length + 1
      )
    );

    const occupied = others.filter(
      (row) => Number(row.sortOrder) === position
    );

    const changed =
      !current ||
      Number(current.sortOrder) !== position;

    if (
      changed &&
      occupied.length > 0 &&
      !data.confirmShift
    ) {
      await db.rollback();

      return {
        success: false,
        requiresConfirmation: true,
        message:
          `Position ${position} is already occupied by ` +
          `${occupied.map((row) => row.title).join(", ")}.\n\n` +
          "Automatically adjust the affected blog posts?",
      };
    }

    others.splice(position - 1, 0, {
      id,
      title: data.title,
      sortOrder: position,
    } as BlogOrderRow);

    await normalizeOrder(
      db,
      others,
      id
    );

    const values = [
      data.title,
      data.excerpt,
      data.categoryId,
      data.image,
      data.imageAlt || data.title,

      JSON.stringify(data.content),

      data.authorName,
      data.authorDesignation || null,
      data.authorImage || null,

      JSON.stringify(
        [...new Set(data.tags)]
      ),

      data.featured ? 1 : 0,
      data.status,
      position,

      data.seoTitle || null,
      data.seoDescription || null,
    ];

    if (data.id) {
      await db.execute(
        `UPDATE BlogPost SET
          title = ?,
          excerpt = ?,
          categoryId = ?,
          image = ?,
          imageAlt = ?,
          content = ?,
          authorName = ?,
          authorDesignation = ?,
          authorImage = ?,
          tags = ?,
          featured = ?,
          status = ?,
          sortOrder = ?,
          seoTitle = ?,
          seoDescription = ?,

          publishedAt = CASE
            WHEN ? = 'PUBLISHED'
            THEN COALESCE(publishedAt, NOW(3))
            ELSE publishedAt
          END,

          updatedAt = NOW(3)

         WHERE id = ?`,
        [
          ...values,
          data.status,
          id,
        ]
      );
    } else {
      const slug = await generateUniqueSlug(
        db,
        data.title
      );

      await db.execute(
        `INSERT INTO BlogPost (
          id,
          slug,
          title,
          excerpt,
          categoryId,
          image,
          imageAlt,
          content,
          authorName,
          authorDesignation,
          authorImage,
          tags,
          featured,
          status,
          sortOrder,
          seoTitle,
          seoDescription,
          publishedAt,
          createdAt,
          updatedAt
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?,
          CASE
            WHEN ? = 'PUBLISHED'
            THEN NOW(3)
            ELSE NULL
          END,
          NOW(3),
          NOW(3)
        )`,
        [
          id,
          slug,
          ...values,
          data.status,
        ]
      );
    }

    await logActivity(
      db,
      admin.id,
      data.id ? "UPDATE" : "CREATE",
      id,
      `Saved blog post: ${data.title}`
    );

    await db.commit();
  } catch (error) {
    await db.rollback();

    console.error("Blog save failed:", error);

    return {
      success: false,
      message: "Unable to save blog post.",
    };
  } finally {
    db.release();
  }

  refreshBlogs();

  return {
    success: true,
    message: data.id
      ? "Blog post updated successfully."
      : "Blog post created successfully.",
  };
}

// DELETE BLOG

export async function deleteBlogAction(
  input: unknown
): Promise<ActionResult> {
  const admin = await requireAdmin();

  const parsed = deleteBlogSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid blog post.",
    };
  }

  const { id } = parsed.data;

  const db = await getDb().getConnection();

  try {
    await db.beginTransaction();

    const rows = await getOrderedBlogs(db);

    const blog = rows.find(
      (row) => row.id === id
    );

    if (!blog) {
      await db.rollback();

      return {
        success: false,
        message: "Blog post not found.",
      };
    }

    await db.execute(
      "DELETE FROM BlogPost WHERE id = ?",
      [id]
    );

    await normalizeOrder(
      db,
      rows.filter((row) => row.id !== id)
    );

    await logActivity(
      db,
      admin.id,
      "DELETE",
      id,
      `Deleted blog post: ${blog.title}`
    );

    await db.commit();
  } catch (error) {
    await db.rollback();

    console.error("Blog deletion failed:", error);

    return {
      success: false,
      message: "Unable to delete blog post.",
    };
  } finally {
    db.release();
  }

  refreshBlogs();

  return {
    success: true,
    message: "Blog post deleted successfully.",
  };
}
