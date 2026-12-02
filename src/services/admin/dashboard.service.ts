
import "server-only";

import type { RowDataPacket } from "mysql2";

import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/permissions";

interface DashboardStats extends RowDataPacket {
  products: number;
  publishedProducts: number;
  categories: number;
  services: number;
  publishedServices: number;
  solutions: number;
  blogPosts: number;
  publishedBlogs: number;
  partners: number;
  projects: number;
}

interface ActivityRow extends RowDataPacket {
  id: string;
  action: string;
  entity: string;
  description: string | null;
  adminName: string | null;
  createdAt: Date;
}

export async function getDashboardData() {
  const admin = await requireAdmin();
  const db = getDb();

  const [stats] = await db.query<DashboardStats[]>(`
    SELECT
      (SELECT COUNT(*) FROM Product) AS products,
      (SELECT COUNT(*) FROM Product WHERE status = 'PUBLISHED') AS publishedProducts,
      (SELECT COUNT(*) FROM ProductCategory) AS categories,
      (SELECT COUNT(*) FROM Service) AS services,
      (SELECT COUNT(*) FROM Service WHERE status = 'PUBLISHED') AS publishedServices,
      (SELECT COUNT(*) FROM Solution) AS solutions,
      (SELECT COUNT(*) FROM BlogPost) AS blogPosts,
      (SELECT COUNT(*) FROM BlogPost WHERE status = 'PUBLISHED') AS publishedBlogs,
      (SELECT COUNT(*) FROM PartnerBrand) AS partners,
      (SELECT COUNT(*) FROM PortfolioProject) AS projects
  `);

  let activities: ActivityRow[] = [];

  if (admin.role === "SUPER_ADMIN") {
    const [rows] = await db.query<ActivityRow[]>(`
      SELECT
        l.id,
        l.action,
        l.entity,
        l.description,
        l.createdAt,
        a.name AS adminName
      FROM ActivityLog l
      LEFT JOIN AdminUser a ON a.id = l.adminId
      ORDER BY l.createdAt DESC
      LIMIT 8
    `);

    activities = rows;
  }

  return {
    admin,
    stats: stats[0],
    activities,
  };
}
