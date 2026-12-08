
import "server-only";

import type { RowDataPacket } from "mysql2/promise";

import { getDb } from "@/lib/db";

import type {
  BlogContentInput,
} from "@/lib/validations/blog";

export interface BlogCategoryRecord {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface BlogRecord {
  id: string;
  title: string;
  slug: string;
  excerpt: string;

  image: string;
  imageAlt: string;

  categoryId: string;
  categoryName: string;

  content: BlogContentInput[];

  authorName: string;
  authorDesignation: string | null;
  authorImage: string | null;

  tags: string[];

  featured: boolean;
  status: "DRAFT" | "PUBLISHED";

  publishedAt: string | null;
  updatedAt: string;

  sortOrder: number;

  seoTitle: string | null;
  seoDescription: string | null;
}

interface BlogRow
  extends RowDataPacket,
    Omit<
      BlogRecord,
      "content" | "tags" | "publishedAt" | "updatedAt"
    > {
  content: unknown;
  tags: unknown;
  publishedAt: Date | string | null;
  updatedAt: Date | string;
}

interface CategoryRow
  extends RowDataPacket,
    BlogCategoryRecord {}

function parseArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) {
    return value as T[];
  }

  if (typeof value === "string") {
    const parsed: unknown = JSON.parse(value);

    if (Array.isArray(parsed)) {
      return parsed as T[];
    }
  }

  throw new Error("Invalid blog JSON data.");
}

export async function getAdminBlogs(): Promise<{
  blogs: BlogRecord[];
  categories: BlogCategoryRecord[];
}> {
  const db = getDb();

  const [[blogs], [categories]] = await Promise.all([
    db.execute<BlogRow[]>(`
      SELECT
        b.id,
        b.title,
        b.slug,
        b.excerpt,
        b.image,
        b.imageAlt,
        b.categoryId,
        c.name AS categoryName,
        b.content,
        b.authorName,
        b.authorDesignation,
        b.authorImage,
        b.tags,
        b.featured,
        b.status,
        b.publishedAt,
        b.updatedAt,
        b.sortOrder,
        b.seoTitle,
        b.seoDescription
      FROM BlogPost b
      INNER JOIN BlogCategory c
        ON c.id = b.categoryId
      ORDER BY
        b.sortOrder ASC,
        b.createdAt DESC,
        b.id ASC
    `),

    db.execute<CategoryRow[]>(`
      SELECT id, name, slug, sortOrder
      FROM BlogCategory
      ORDER BY sortOrder ASC, name ASC
    `),
  ]);

  return {
    blogs: blogs.map((row) => ({
      ...row,

      content: parseArray<BlogContentInput>(
        row.content
      ),

      tags: parseArray<string>(row.tags),

      featured: Boolean(row.featured),

      sortOrder: Number(row.sortOrder),

      publishedAt: row.publishedAt
        ? new Date(row.publishedAt).toISOString()
        : null,

      updatedAt:
        new Date(row.updatedAt).toISOString(),
    })),

    categories: categories.map((row) => ({
      ...row,
      sortOrder: Number(row.sortOrder),
    })),
  };
}
