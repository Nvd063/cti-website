import type { Metadata } from "next";
import { Suspense } from "react";

import StoreCatalog from "@/components/store/StoreCatalog";
import StoreCTA from "@/components/store/StoreCTA";

import {
  getAllProducts,
  getProductCategories,
} from "@/services/product.service";

/* =========================================
   SEO METADATA
========================================= */

export const metadata: Metadata = {
  title: "Products | CTI System & Solutions",

  description:
    "Explore professional fire safety, security, building automation, emergency lighting and infrastructure products from CTI System & Solutions in Pakistan.",

  openGraph: {
    title: "Products | CTI System & Solutions",

    description:
      "Discover professional safety, security and integrated technology products. Contact our team directly for product inquiries and quotations.",

    type: "website",
  },
};

/* =========================================
   STORE CONTENT
========================================= */

async function StoreContent() {
  const [products, categories] = await Promise.all([
    getAllProducts(),
    getProductCategories(),
  ]);

  return (
    <StoreCatalog
      products={products}
      categories={categories}
    />
  );
}

/* =========================================
   STORE LOADING SKELETON
========================================= */

function StoreSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading products"
      className="mx-auto w-full max-w-7xl animate-pulse px-4 py-12 motion-reduce:animate-none"
    >
      <div className="mb-8 h-10 w-48 rounded-lg bg-slate-200" />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="h-64 rounded-2xl bg-slate-200 md:h-80"
          />
        ))}
      </div>
    </div>
  );
}

/* =========================================
   CTA LOADING SKELETON
========================================= */

function StoreCTASkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading contact information"
      className="mx-auto w-full max-w-[1600px] px-3 pb-6 sm:px-6 sm:pb-10 lg:px-10"
    >
      <div className="h-32 animate-pulse rounded-2xl bg-slate-200 motion-reduce:animate-none sm:h-36" />
    </div>
  );
}

/* =========================================
   MAIN PRODUCTS PAGE
========================================= */

export default function StorePage() {
  return (
    <main className="min-h-screen bg-[#f5f7fa]">

      {/* PRODUCT CATALOG */}

      <Suspense fallback={<StoreSkeleton />}>
        <StoreContent />
      </Suspense>

      {/* CONTACT & QUOTATION */}

      <Suspense fallback={<StoreCTASkeleton />}>
        <StoreCTA />
      </Suspense>

    </main>
  );
}