import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db";

import type {
  Product,
  ProductCategory,
  PublicProduct,
  ProductFilters,
  ProductQueryResult,
} from "@/types/product";

function parseJson<T>(value: unknown): T | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }

  return typeof value === "string" ? (JSON.parse(value) as T) : (value as T);
}

export async function getProductCategories(): Promise<ProductCategory[]> {
  "use cache";

  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 3600,
  });

  cacheTag("public-products");

  const [rows] = await getDb().execute<RowDataPacket[]>(`
    SELECT id, name, slug, description,
           image, sortOrder, status
    FROM ProductCategory
    WHERE status = 'PUBLISHED'
    ORDER BY sortOrder ASC, name ASC
  `);

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? undefined,
    image: row.image ?? undefined,
    sortOrder: Number(row.sortOrder),
    status: "PUBLISHED",
  }));
}

export async function getAllProducts(): Promise<PublicProduct[]> {
  "use cache";

  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 3600,
  });

  cacheTag("public-products");

  const [rows] = await getDb().execute<RowDataPacket[]>(`
    SELECT p.*
    FROM Product p
    INNER JOIN ProductCategory c
      ON c.id = p.categoryId
    WHERE p.status = 'PUBLISHED'
      AND c.status = 'PUBLISHED'
    ORDER BY p.sortOrder ASC, p.createdAt DESC
  `);

  const categories = await getProductCategories();

  const categoryMap = new Map(
    categories.map((category) => [category.id, category]),
  );

  const products: PublicProduct[] = [];

  for (const row of rows) {
    const category = categoryMap.get(row.categoryId);

    if (!category) continue;

    const price = row.price === null ? null : Number(row.price);

    const showPrice =
      Boolean(row.showPrice) &&
      price !== null &&
      Number.isFinite(price) &&
      price >= 0;

    products.push({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      shortDescription: row.shortDescription,
      categoryId: row.categoryId,
      category,

      brand: row.brand ?? undefined,
      model: row.model ?? undefined,
      sku: row.sku ?? undefined,

      image: row.image,
      gallery: parseJson<Product["gallery"]>(row.gallery),

      price: showPrice ? price : null,
      showPrice,
      currency: row.currency,

      features: parseJson<Product["features"]>(row.features),

      specifications: parseJson<Product["specifications"]>(row.specifications),

      whatsappMessage: row.whatsappMessage ?? undefined,

      featured: Boolean(row.featured),
      status: "PUBLISHED",
      sortOrder: Number(row.sortOrder),

      seoTitle: row.seoTitle ?? undefined,
      seoDescription: row.seoDescription ?? undefined,
    });
  }

  return products;
}

// ========================================
// GET FEATURED PRODUCTS
// ========================================

export async function getFeaturedProducts(limit = 8): Promise<PublicProduct[]> {
  const allProducts = await getAllProducts();

  return allProducts
    .filter((product) => product.featured)
    .slice(0, Math.max(0, limit));
}

// ========================================
// GET PRODUCT BY SLUG
// ========================================

export async function getProductBySlug(
  slug: string,
): Promise<PublicProduct | null> {
  const allProducts = await getAllProducts();

  return allProducts.find((product) => product.slug === slug) ?? null;
}

// ========================================
// GET PRODUCTS BY CATEGORY
// ========================================

export async function getProductsByCategory(
  categorySlug: string,
): Promise<PublicProduct[]> {
  const allProducts = await getAllProducts();

  return allProducts.filter(
    (product) => product.category.slug === categorySlug,
  );
}

// ========================================
// SEARCH, FILTER, SORT & PAGINATION
// ========================================

export async function getFilteredProducts(
  filters: ProductFilters = {},
): Promise<ProductQueryResult> {
  let result = await getAllProducts();

  const search = filters.search?.trim().toLowerCase() ?? "";

  // Search
  if (search) {
    result = result.filter((product) => {
      const searchableText = [
        product.name,
        product.description,
        product.shortDescription,
        product.category.name,
        product.brand,
        product.model,
        product.sku,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(search);
    });
  }

  // Category Filter
  if (filters.category && filters.category !== "all") {
    result = result.filter(
      (product) => product.category.slug === filters.category,
    );
  }

  // Featured Filter
  if (filters.featured !== undefined) {
    result = result.filter((product) => product.featured === filters.featured);
  }

  // Sorting
  switch (filters.sort) {
    case "name-asc":
      result.sort((a, b) => a.name.localeCompare(b.name));
      break;

    case "name-desc":
      result.sort((a, b) => b.name.localeCompare(a.name));
      break;

    case "price-low":
      result.sort((a, b) => {
        if (a.price === null) {
          return b.price === null ? 0 : 1;
        }

        if (b.price === null) return -1;

        return a.price - b.price;
      });
      break;

    case "price-high":
      result.sort((a, b) => {
        if (a.price === null) {
          return b.price === null ? 0 : 1;
        }

        if (b.price === null) return -1;

        return b.price - a.price;
      });
      break;

    case "featured":
    default:
      result.sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) || a.sortOrder - b.sortOrder,
      );
      break;
  }

  // Pagination
  const total = result.length;

  const requestedLimit = filters.limit ?? 12;

  const limit = Number.isFinite(requestedLimit)
    ? Math.min(100, Math.max(1, Math.floor(requestedLimit)))
    : 12;

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const requestedPage = filters.page ?? 1;

  const page = Number.isFinite(requestedPage)
    ? Math.min(totalPages, Math.max(1, Math.floor(requestedPage)))
    : 1;

  const startIndex = (page - 1) * limit;

  return {
    products: result.slice(startIndex, startIndex + limit),
    total,
    page,
    limit,
    totalPages,
  };
}
