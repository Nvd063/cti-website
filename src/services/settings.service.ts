import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";

import { getDb } from "@/lib/db";

import {
  settingKeys,
  settingsSchemas,
  isSettingKey,
} from "@/lib/validations/settings";

import type { SettingsData } from "@/lib/validations/settings";

interface SettingRow extends RowDataPacket {
  key: string;
  value: unknown;
}

export async function getWebsiteSettings(): Promise<SettingsData> {
  "use cache";

  cacheLife({
    stale: 30,
    revalidate: 60,
    expire: 3600,
  });

  cacheTag("website-settings");

  const placeholders = settingKeys.map(() => "?").join(", ");

  const [rows] = await getDb().execute<SettingRow[]>(
    `SELECT \`key\`, value
     FROM SiteSetting
     WHERE \`key\` IN (${placeholders})`,
    settingKeys,
  );

  const settings: Record<string, unknown> = {};

  for (const row of rows) {
    if (!isSettingKey(row.key)) continue;

    const value =
      typeof row.value === "string" ? JSON.parse(row.value) : row.value;

    const parsed = settingsSchemas[row.key].safeParse(value);

    if (!parsed.success) {
      throw new Error(`Invalid website setting: ${row.key}`);
    }

    settings[row.key] = parsed.data;
  }

  // SEO does not currently exist in SiteSetting.

  settings["seo.settings"] ??= {
    title: "CTI System & Solutions",
    description:
      "Integrated fire safety, security and technology solutions across Pakistan.",
    ogImage: "",
  };

  for (const key of settingKeys) {
    if (!(key in settings)) {
      throw new Error(`Missing website setting: ${key}`);
    }
  }

  return settings as SettingsData;
}
