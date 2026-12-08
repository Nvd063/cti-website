import { Suspense } from "react";

import { requireAdmin } from "@/lib/permissions";

import { getAdminContent } from "@/services/admin/content.service";

import ContentManager from "@/components/admin/content/ContentManager";

export const instant = false;

async function WebsiteContent() {
  await requireAdmin();

  const sections = await getAdminContent();

  return <ContentManager sections={sections} />;
}

export default function WebsiteContentPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading website content...
        </div>
      }
    >
      <WebsiteContent />
    </Suspense>
  );
}