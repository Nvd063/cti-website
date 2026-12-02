import "server-only";

import type { RowDataPacket } from "mysql2";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";

export interface AdminProduct extends RowDataPacket {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  categoryId: string;
  categoryName: string;
  brand: string | null;
  model: string | null;
  sku: string | null;
  image: string;
  price: string | null;
  showPrice: number;
  currency: string;
  featured: number;
  status: "DRAFT" | "PUBLISHED";
  sortOrder: number;
  whatsappMessage: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

interface CategoryRow extends RowDataPacket {
  id: string;
  name: string;
  status: "DRAFT" | "PUBLISHED";
}

export async function getAdminProducts() {
  await requireAdmin();

  const [rows] = await getDb().query<AdminProduct[]>(`
    SELECT p.*, c.name AS categoryName
    FROM Product p
    INNER JOIN ProductCategory c ON c.id = p.categoryId
    ORDER BY p.sortOrder ASC, p.createdAt DESC
  `);

  return rows.map((product) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    shortDescription: product.shortDescription,
    categoryId: product.categoryId,
    categoryName: product.categoryName,
    brand: product.brand,
    model: product.model,
    sku: product.sku,
    image: product.image,
    price: product.price === null
      ? null
      : String(product.price),
    showPrice: Boolean(product.showPrice),
    currency: product.currency,
    featured: Boolean(product.featured),
    status: product.status,
    sortOrder: product.sortOrder,
    whatsappMessage: product.whatsappMessage,
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
  }));
}

export async function getAdminProductCategories() {
  await requireAdmin();

  const [rows] = await getDb().query<CategoryRow[]>(`
    SELECT id, name, status
    FROM ProductCategory
    ORDER BY sortOrder ASC, name ASC
  `);

  return rows.map((category) => ({
    id: category.id,
    name: category.name,
    status: category.status,
  }));
}

export type ProductRecord =
  Awaited<ReturnType<typeof getAdminProducts>>[number];

export type ProductCategoryOption =
  Awaited<ReturnType<typeof getAdminProductCategories>>[number];