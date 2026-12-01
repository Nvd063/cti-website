import type { Prisma } from "../../src/generated/prisma/client";
import { aboutData } from "../../src/data/about";

export async function seedAbout(db: Prisma.TransactionClient) {
  for (const stat of aboutData.stats) {
    await db.companyStat.upsert({
      where: { id: stat.id },
      update: {},
      create: stat,
    });
  }

  for (const principle of aboutData.principles) {
    await db.companyPrinciple.upsert({
      where: { id: principle.id },
      update: {},
      create: principle,
    });
  }

  for (const member of aboutData.team) {
    await db.teamMember.upsert({
      where: { id: member.id },
      update: {},
      create: member,
    });
  }

  const sections = [
    {
      section: "hero",
      content: { ...aboutData.hero },
      isVisible: aboutData.sections.hero,
      sortOrder: 1,
    },
    {
      section: "stats",
      content: {},
      isVisible: aboutData.sections.stats,
      sortOrder: 2,
    },
    {
      section: "ceo",
      content: { ...aboutData.ceo },
      isVisible: aboutData.sections.ceo,
      sortOrder: 3,
    },
    {
      section: "principles",
      content: {},
      isVisible: aboutData.sections.principles,
      sortOrder: 4,
    },
    {
      section: "team",
      content: {},
      isVisible: aboutData.sections.team,
      sortOrder: 5,
    },
    {
      section: "cta",
      content: { ...aboutData.cta },
      isVisible: aboutData.sections.cta,
      sortOrder: 6,
    },
    {
      section: "seo",
      content: { ...aboutData.seo },
      isVisible: true,
      sortOrder: 7,
    },
  ];

  for (const section of sections) {
    await db.pageContent.upsert({
      where: {
        page_section: {
          page: "about",
          section: section.section,
        },
      },
      update: {},
      create: {
        page: "about",
        ...section,
        content: section.content as Prisma.InputJsonValue,
      },
    });
  }

  console.log("About page seeded.");
}