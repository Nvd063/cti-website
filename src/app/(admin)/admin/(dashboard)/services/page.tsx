
import { Suspense } from "react";

import { requireAdmin } from "@/lib/permissions";

import { getAdminServices } from "@/services/admin/services.service";

import ServicesManager from "@/components/admin/services/ServicesManager";

export const instant = false;

async function ServicesContent() {
  await requireAdmin();

  const services = await getAdminServices();

  return <ServicesManager services={services} />;
}

export default function ServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading services...
        </div>
      }
    >
      <ServicesContent />
    </Suspense>
  );
}
