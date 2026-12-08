import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { RowDataPacket } from "mysql2/promise";

import { getDb } from "@/lib/db";

import { getContentSection } from "@/config/content.config";

export type PublicContentRecord = {
  id: string;
  [key: string]: unknown;
};

// UNIVERSAL PUBLIC CONTENT FETCHER

export async function getPublicContent<
  T extends PublicContentRecord = PublicContentRecord
>(
  sectionKey: string
): Promise<T[]> {
  "use cache";

  cacheLife({
    stale: 60,
    revalidate: 60,
    expire: 3600,
  });

  cacheTag("website-content");

  const section = getContentSection(sectionKey);

  if (!section) {
    throw new Error("Invalid public content section.");
  }

  const db = getDb();

  const [columns] = await db.query<RowDataPacket[]>(
    `SHOW COLUMNS FROM \`${section.table}\``
  );

  const names = new Set(
    columns.map((column) => String(column.Field))
  );

  const selected = [
    "id",
    ...section.fields
      .map((field) => field.name)
      .filter((name) => names.has(name)),
  ];

  // ADDITIONAL PUBLIC FIELDS

  for (const name of ["slug", "gallery"]) {
    if (
      names.has(name) &&
      !selected.includes(name)
    ) {
      selected.push(name);
    }
  }

  const where = names.has("isVisible")
    ? "WHERE isVisible = 1"
    : "";

  const order = names.has("sortOrder")
    ? "sortOrder ASC, id ASC"
    : "id ASC";

  const [rows] = await db.query<RowDataPacket[]>(`
    SELECT
      ${selected
        .map((name) => `\`${name}\``)
        .join(", ")}
    FROM \`${section.table}\`
    ${where}
    ORDER BY ${order}
  `);

  return rows.map((row) => {
    const record: PublicContentRecord = {
      ...row,
      id: String(row.id),
    };

    for (const key of ["isVisible", "featured"]) {
      if (key in record) {
        record[key] = Boolean(record[key]);
      }
    }

    if ("sortOrder" in record) {
      record.sortOrder = Number(record.sortOrder);
    }

    for (const key of ["content", "gallery"]) {
      if (typeof record[key] === "string") {
        record[key] = JSON.parse(
          record[key] as string
        );
      }
    }

    return record as T;
  });
}

// HERO SLIDER

export interface PublicHeroSlide
  extends PublicContentRecord {
  image: string;
  imageAlt: string;
  title: string | null;
  subtitle: string | null;
  description: string | null;
  buttonLabel: string | null;
  buttonHref: string | null;
  sortOrder: number;
}

export async function getHeroSlides() {
  return getPublicContent<PublicHeroSlide>("hero");
}

// PARTNER BRANDS

export interface PublicPartnerBrand
  extends PublicContentRecord {
  name: string;
  image: string;
  website: string | null;
  sortOrder: number;
}

export async function getPartnerBrands() {
  return getPublicContent<PublicPartnerBrand>(
    "partners"
  );
}

// CERTIFICATIONS

export interface PublicCertification
  extends PublicContentRecord {
  name: string;
  image: string;
  description: string | null;
  sortOrder: number;
}

export async function getCertifications() {
  return getPublicContent<PublicCertification>(
    "certifications"
  );
}

// COMPANY STATISTICS

export async function getCompanyStats() {
  return getPublicContent("statistics");
}

// COMPANY PRINCIPLES

export async function getCompanyPrinciples() {
  return getPublicContent("principles");
}

// LEADERSHIP TEAM

export async function getTeamMembers() {
  return getPublicContent("team");
}

// PORTFOLIO PROJECTS

export async function getPortfolioProjects() {
  return getPublicContent("portfolio");
}

// CONTACT OFFICES

export async function getContactOffices() {
  return getPublicContent("offices");
}

// CONTACT CHANNELS

export async function getContactChannels() {
  return getPublicContent("channels");
}

// PAGE CONTENT

export async function getPageContent(
  page: string
) {
  const records = await getPublicContent("pages");

  return records.filter(
    (record) => record.page === page
  );
}

// INDIVIDUAL PAGE SECTION

export async function getPageSection(
  page: string,
  section: string
) {
  const records = await getPageContent(page);

  return records.find(
    (record) => record.section === section
  );
}