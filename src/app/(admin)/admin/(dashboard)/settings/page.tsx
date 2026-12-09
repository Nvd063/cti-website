import { Suspense } from "react";

import SettingsManager from "@/components/admin/settings/SettingsManager";

import { getWebsiteSettings } from "@/services/settings.service";
import { requireAdmin } from "@/lib/permissions";

export const instant = false;

async function SettingsContent() {
  await requireAdmin([
    "SUPER_ADMIN",
    "ADMIN",
  ]);

  const settings = await getWebsiteSettings();

  return (
    <SettingsManager settings={settings} />
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse rounded-2xl bg-white p-8 text-sm text-slate-500">
          Loading website settings...
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}