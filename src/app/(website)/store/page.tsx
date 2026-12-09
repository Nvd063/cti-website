import type { Metadata } from "next";

import StoreCatalog from "@/components/store/StoreCatalog";
import StoreCTA from "@/components/store/StoreCTA";
import { Suspense } from "react";
import {
  getAllProducts,
  getProductCategories,
} from "@/services/product.service";

export const metadata: Metadata = {
  title: "Product Store | CTI System & Solutions",
  description:
    "Explore professional fire safety, security, building automation, emergency lighting and infrastructure products from CTI System & Solutions in Pakistan.",

  openGraph: {
    title: "Product Store | CTI System & Solutions",
    description:
      "Discover professional safety, security and integrated technology products. Contact our team directly for product inquiries and quotations.",
    type: "website",
  },
};

async function StoreContent() {
  const [products, categories] = await Promise.all([
    getAllProducts(),
    getProductCategories(),
  ]);

  return <StoreCatalog products={products} categories={categories} />;
}

function StoreSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl animate-pulse px-4 py-12">
      <div className="mb-8 h-10 w-48 rounded-lg bg-slate-200" />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="h-64 rounded-2xl bg-slate-200 md:h-80" />
        ))}
      </div>
    </div>
  );
}

export default function StorePage() {
  return (
    <main className="min-h-screen bg-[#f5f7fa]">
      <Suspense fallback={<StoreSkeleton />}>
        <StoreContent />
      </Suspense>

      <StoreCTA />
    </main>
  );
}
