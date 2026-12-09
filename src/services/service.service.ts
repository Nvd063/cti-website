import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db";
import type { Service } from "@/types/service";

export async function getAllServices(): Promise<Service[]> {
  "use cache";

  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 3600,
  });

  cacheTag("public-services");

  const db = getDb();

  const [[services], [solutions]] = await Promise.all([
    db.execute<RowDataPacket[]>(`
      SELECT *
      FROM Service
      WHERE status = 'PUBLISHED'
      ORDER BY sortOrder ASC, name ASC
    `),

    db.execute<RowDataPacket[]>(`
      SELECT sol.*
      FROM Solution sol
      INNER JOIN Service s
        ON s.id = sol.serviceId
      WHERE sol.isVisible = 1
        AND s.status = 'PUBLISHED'
      ORDER BY sol.sortOrder ASC, sol.title ASC
    `),
  ]);

  const solutionMap = new Map<
    string,
    Service["solutions"]
  >();

  for (const row of solutions) {
    const items = solutionMap.get(row.serviceId) ?? [];

    items.push({
      id: row.id,
      title: row.title,
      slug: row.slug,
      image: row.image ?? undefined,
      description: row.description ?? undefined,
      whatsappMessage: row.whatsappMessage ?? undefined,
    });

    solutionMap.set(row.serviceId, items);
  }

  return services.map((row) => ({
    id: row.id,
    name: row.name,
    title: row.title,
    slug: row.slug,
    description: row.description,
    image: row.image,
    category: row.category ?? undefined,

    heroTitle: row.heroTitle ?? undefined,
    heroImage: row.heroImage ?? undefined,
    heroDescription: row.heroDescription ?? undefined,

    overviewTitle: row.overviewTitle ?? undefined,
    overview: row.overview ?? undefined,

    featured: Boolean(row.featured),
    status: "PUBLISHED",
    sortOrder: Number(row.sortOrder),

    seoTitle: row.seoTitle ?? undefined,
    seoDescription: row.seoDescription ?? undefined,

    solutions: solutionMap.get(row.id) ?? [],
  }));
}

export async function getFeaturedServices(): Promise<Service[]> {
  const services = await getAllServices();

  return services.filter((service) => service.featured);
}

export async function getServiceBySlug(
  slug: string
): Promise<Service | undefined> {
  const services = await getAllServices();

  return services.find((service) => service.slug === slug);
}

export async function getRelatedServices(
  currentSlug: string,
  limit = 4
): Promise<Service[]> {
  const services = await getAllServices();

  return services
    .filter((service) => service.slug !== currentSlug)
    .slice(0, limit);
}

export async function getAllServiceSlugs(): Promise<string[]> {
  const services = await getAllServices();

  return services.map((service) => service.slug);
}