import ProductsManager from "@/components/admin/products/ProductsManager";

import {
  getAdminProducts,
  getAdminProductCategories,
} from "@/services/admin/products.service";

import { requireAdmin } from "@/lib/permissions";

export const instant = false;

export default async function AdminProductsPage() {
  const admin = await requireAdmin();

  const [products, categories] = await Promise.all([
    getAdminProducts(),
    getAdminProductCategories(),
  ]);

  return (
    <ProductsManager
      products={products}
      categories={categories}
      canDelete={
        admin.role === "SUPER_ADMIN" ||
        admin.role === "ADMIN"
      }
    />
  );
}