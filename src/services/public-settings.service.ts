import "server-only";

import { cacheTag, cacheLife } from "next/cache";
import { getWebsiteSettings } from "@/services/settings.service";
import type { ContactConfig } from "@/config/contact";

export async function getPublicContactConfig(): Promise<ContactConfig> {
  "use cache";

  cacheTag("website-settings");

  cacheLife({
    stale: 30,
    revalidate: 60,
    expire: 3600,
  });

  const settings = await getWebsiteSettings();

  const company = settings["company.info"];
  const contact = settings["company.contact"];

  return {
    companyName: company.name,
    phone: contact.hotline,
    phoneLink: contact.hotlineHref.replace(/^tel:/, ""),
    whatsapp: contact.whatsapp,
    whatsappBaseUrl: "https://wa.me/",
  };
}