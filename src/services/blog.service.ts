
import "server-only";

import type { RowDataPacket } from "mysql2/promise";

import {
  cacheLife,
  cacheTag,
} from "next/cache";

import { getDb } from "@/lib/db";

import type {
  BlogCategory,
  BlogContentBlock,
  PublicBlogPost,
} from "@/types/blog";

interface CategoryRow
  extends RowDataPacket,
    BlogCategory {}

interface BlogRow extends RowDataPacket {
  id: string;
  title: string;
  slug: string;
  excerpt: string;

  content: unknown;

  image: string;
  imageAlt: string;

  categoryId: string;
  categoryName: string;
  categorySlug: string;
  categorySortOrder: number;

  authorName: string;
  authorDesignation: string | null;
  authorImage: string | null;

  tags: unknown;

  featured: number;
  status: "PUBLISHED";

  publishedAt: Date | string;
  updatedAt: Date | string;

  sortOrder: number;

  seoTitle: string | null;
  seoDescription: string | null;
}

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

function calculateReadingTime(
  content: BlogContentBlock[]
) {
  const text = content
    .map((block) => {
      if (block.type === "list") {
        return block.items?.join(" ") ?? "";
      }

      return block.text ?? "";
    })
    .join(" ");

  const words = text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return Math.max(
    1,
    Math.ceil(words / 200)
  );
}

export async function getBlogCategories(): Promise<BlogCategory[]> {
  "use cache";

  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 3600,
  });

  cacheTag("public-blogs");

  const [rows] =
    await getDb().execute<CategoryRow[]>(`
      SELECT id, name, slug, sortOrder
      FROM BlogCategory
      ORDER BY sortOrder ASC, name ASC
    `);

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    sortOrder: Number(row.sortOrder),
  }));
}

export async function getAllBlogPosts(): Promise<PublicBlogPost[]> {
  "use cache";

  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 3600,
  });

  cacheTag("public-blogs");

  const [rows] =
    await getDb().execute<BlogRow[]>(`
      SELECT
        b.id,
        b.title,
        b.slug,
        b.excerpt,
        b.content,
        b.image,
        b.imageAlt,
        b.categoryId,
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
        b.seoDescription,

        c.name AS categoryName,
        c.slug AS categorySlug,
        c.sortOrder AS categorySortOrder

      FROM BlogPost b

      INNER JOIN BlogCategory c
        ON c.id = b.categoryId

      WHERE b.status = 'PUBLISHED'
        AND b.publishedAt IS NOT NULL
        AND b.publishedAt <= NOW(3)

      ORDER BY
        b.sortOrder ASC,
        b.publishedAt DESC,
        b.id ASC
    `);

  return rows.map((row) => {
    const content =
      parseArray<BlogContentBlock>(row.content);

    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      excerpt: row.excerpt,

      content,

      image: row.image,
      imageAlt: row.imageAlt,

      categoryId: row.categoryId,

      category: {
        id: row.categoryId,
        name: row.categoryName,
        slug: row.categorySlug,
        sortOrder: Number(row.categorySortOrder),
      },

      author: {
        name: row.authorName,
        designation:
          row.authorDesignation ?? undefined,
        image: row.authorImage ?? undefined,
      },

      tags: parseArray<string>(row.tags),

      featured: Boolean(row.featured),

      status: row.status,

      publishedAt:
        new Date(row.publishedAt).toISOString(),

      updatedAt:
        new Date(row.updatedAt).toISOString(),

      sortOrder: Number(row.sortOrder),

      seoTitle: row.seoTitle ?? undefined,
      seoDescription:
        row.seoDescription ?? undefined,

      readingTime: calculateReadingTime(content),
    };
  });
}

export async function getBlogPosts() {
  return getAllBlogPosts();
}

export async function getFeaturedBlogPosts(
  limit = 3
) {
  const posts = await getAllBlogPosts();

  return posts
    .filter((post) => post.featured)
    .slice(0, limit);
}

export async function getBlogPostBySlug(
  slug: string
) {
  const posts = await getAllBlogPosts();

  return posts.find(
    (post) => post.slug === slug
  );
}

export async function getBlogBySlug(
  slug: string
) {
  return getBlogPostBySlug(slug);
}

export async function getBlogSlugs() {
  const posts = await getAllBlogPosts();

  return posts.map((post) => post.slug);
}

export async function getBlogsByCategory(
  categorySlug: string
) {
  const posts = await getAllBlogPosts();

  return posts.filter(
    (post) =>
      post.category.slug === categorySlug
  );
}

export async function getRelatedBlogPosts(
  slug: string,
  limit = 3
) {
  const posts = await getAllBlogPosts();

  const current = posts.find(
    (post) => post.slug === slug
  );

  return posts
    .filter((post) => post.slug !== slug)
    .sort((a, b) => {
      const aRelated =
        a.categoryId === current?.categoryId ? 1 : 0;

      const bRelated =
        b.categoryId === current?.categoryId ? 1 : 0;

      return bRelated - aRelated;
    })
    .slice(0, limit);
}
