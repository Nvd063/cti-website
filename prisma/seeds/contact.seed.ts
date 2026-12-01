import type { Prisma } from "../../src/generated/prisma/client";
import { contactPageData } from "../../src/data/contact";

export async function seedContact(db: Prisma.TransactionClient) {
  for (const [index, channel] of contactPageData.channels.entries()) {
    await db.contactChannel.upsert({
      where: { id: channel.id },
      update: {},
      create: {
        ...channel,
        sortOrder: index + 1,
      },
    });
  }

  for (const office of contactPageData.offices) {
    await db.contactOffice.upsert({
      where: { id: office.id },
      update: {},
      create: office,
    });
  }

  const sections = [
    {
      section: "hero",
      content: { ...contactPageData.hero },
      sortOrder: 1,
    },
    {
      section: "services",
      content: {
        items: contactPageData.services,
      },
      sortOrder: 2,
    },
    {
      section: "seo",
      content: { ...contactPageData.seo },
      sortOrder: 3,
    },
  ];

  for (const section of sections) {
    await db.pageContent.upsert({
      where: {
        page_section: {
          page: "contact",
          section: section.section,
        },
      },
      update: {},
      create: {
        page: "contact",
        ...section,
        content: section.content as Prisma.InputJsonValue,
        isVisible: true,
      },
    });
  }

  await db.siteSetting.upsert({
    where: { key: "contact.whatsapp" },
    update: {},
    create: {
      key: "contact.whatsapp",
      value: contactPageData.whatsapp,
      group: "contact",
      description: "Primary company WhatsApp number",
    },
  });

  console.log("Contact page seeded.");
}