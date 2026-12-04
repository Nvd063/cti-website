
import { Suspense } from "react";

import { requireAdmin } from "@/lib/permissions";

import { getAdminCategories } from "@/services/admin/categories.service";

import CategoriesManager from "@/components/admin/categories/CategoriesManager";

export const instant = false;

async function CategoriesContent() {
  await requireAdmin();

  const data = await getAdminCategories();

  return (
    <CategoriesManager
      productCategories={data.productCategories}
      blogCategories={data.blogCategories}
    />
  );
}

export default function CategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading categories...
        </div>
      }
    >
      <CategoriesContent />
    </Suspense>
  );
}
