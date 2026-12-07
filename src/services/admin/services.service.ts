
import "server-only";

import type { RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db";

export interface SolutionRecord {
  id: string;
  serviceId: string;
  title: string;
  slug: string;
  image: string | null;
  description: string | null;
  whatsappMessage: string | null;
  sortOrder: number;
  isVisible: boolean;
}

export interface ServiceRecord {
  id: string;
  name: string;
  title: string;
  slug: string;
  description: string;
  image: string;
  category: string | null;

  heroTitle: string | null;
  heroImage: string | null;
  heroDescription: string | null;

  overviewTitle: string | null;
  overview: string | null;

  featured: boolean;
  status: "DRAFT" | "PUBLISHED";
  sortOrder: number;

  seoTitle: string | null;
  seoDescription: string | null;

  solutions: SolutionRecord[];
}

interface ServiceRow
  extends RowDataPacket,
    Omit<ServiceRecord, "solutions"> {}

interface SolutionRow
  extends RowDataPacket,
    SolutionRecord {}

export async function getAdminServices(): Promise<ServiceRecord[]> {
  const db = getDb();

  const [[services], [solutions]] = await Promise.all([
    db.execute<ServiceRow[]>(`
      SELECT
        id,
        name,
        title,
        slug,
        description,
        image,
        category,
        heroTitle,
        heroImage,
        heroDescription,
        overviewTitle,
        overview,
        featured,
        status,
        sortOrder,
        seoTitle,
        seoDescription
      FROM Service
      ORDER BY sortOrder ASC, name ASC, id ASC
    `),

    db.execute<SolutionRow[]>(`
      SELECT
        id,
        serviceId,
        title,
        slug,
        image,
        description,
        whatsappMessage,
        sortOrder,
        isVisible
      FROM Solution
      ORDER BY sortOrder ASC, title ASC, id ASC
    `),
  ]);

  const solutionMap = new Map<string, SolutionRecord[]>();

  for (const row of solutions) {
    const solution: SolutionRecord = {
      ...row,
      sortOrder: Number(row.sortOrder),
      isVisible: Boolean(row.isVisible),
    };

    const existing = solutionMap.get(row.serviceId) ?? [];

    existing.push(solution);

    solutionMap.set(row.serviceId, existing);
  }

  return services.map((row) => ({
    ...row,
    featured: Boolean(row.featured),
    sortOrder: Number(row.sortOrder),
    solutions: solutionMap.get(row.id) ?? [],
  }));
}
