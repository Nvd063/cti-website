import "server-only";

import { contactPageData } from "@/data/contact";
import { getWebsiteSettings } from "@/services/settings.service";

import {
  getContactOffices,
  getContactChannels,
} from "@/services/content.service";

import type {
  ContactPageData,
  ContactChannel,
  ContactOffice,
} from "@/types/contact";

export async function getContactPageData(): Promise<ContactPageData> {
  const [settings, officeRecords, channelRecords] =
    await Promise.all([
      getWebsiteSettings(),
      getContactOffices(),
      getContactChannels(),
    ]);

  const contact = settings["company.contact"];

  const offices: ContactOffice[] = officeRecords.map(
    (office) => ({
      id: String(office.id),
      city: String(office.city ?? office.name ?? ""),
      address: String(office.address ?? ""),
      phone: office.phone
        ? String(office.phone)
        : undefined,
      email: office.email
        ? String(office.email)
        : undefined,
      mapUrl: office.mapUrl
        ? String(office.mapUrl)
        : undefined,
      isHeadOffice: Boolean(office.isHeadOffice),
      enabled: true,
      sortOrder: Number(office.sortOrder ?? 0),
    })
  );

  const channels: ContactChannel[] = [];

  for (const record of channelRecords) {
    const type = String(
      record.type ?? record.icon ?? ""
    ).toLowerCase();

    if (
      type !== "phone" &&
      type !== "email" &&
      type !== "whatsapp"
    ) {
      continue;
    }

    const channel: ContactChannel = {
      id: String(record.id),
      title: String(record.label ?? ""),
      value: String(record.value ?? ""),
      description: String(record.description ?? ""),
      href: String(record.href ?? ""),
      icon: type,
      enabled: true,
    };

    if (type === "phone") {
      channel.value = contact.hotline;
      channel.href = contact.hotlineHref;
    }

    if (type === "whatsapp") {
      channel.href =
        `${contact.whatsappBaseUrl}${contact.whatsapp}`;

      channel.value =
        channel.value || "Start a Conversation";
    }

    if (type === "email") {
      const email = contact.emails[0];

      if (!email) continue;

      channel.value = email;
      channel.href = `mailto:${email}`;
    }

    channels.push(channel);
  }

  return {
    ...contactPageData,
    whatsapp: contact.whatsapp,
    channels,
    offices,
  };
}

export async function getContactPageSEO() {
  return contactPageData.seo;
}