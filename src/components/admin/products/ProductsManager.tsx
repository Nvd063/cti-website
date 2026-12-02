
"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  LoaderCircle,
  X,
} from "lucide-react";

import ProductForm from "./ProductForm";
import { deleteProductAction } from "@/actions/product.actions";

import type {
  ProductRecord,
  ProductCategoryOption,
} from "@/services/admin/products.service";

interface Props {
  products: ProductRecord[];
  categories: ProductCategoryOption[];
  canDelete: boolean;
}

export default function ProductsManager({
  products,
  categories,
  canDelete,
}: Props) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] =
    useState<ProductRecord | null>(null);

  const [deleting, setDeleting] =
    useState<ProductRecord | null>(null);

  const [pending, setPending] = useState(false);

  const [notice, setNotice] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch = [
        product.name,
        product.brand,
        product.model,
        product.sku,
        product.categoryName,
      ].some((value) =>
        value?.toLowerCase().includes(query)
      );

      return (
        matchesSearch &&
        (!category || product.categoryId === category) &&
        (!status || product.status === status)
      );
    });
  }, [products, search, category, status]);

  function openForm(product: ProductRecord | null) {
    setEditing(product);
    setFormOpen(true);
  }

  async function confirmDelete() {
    if (!deleting || pending) return;

    setPending(true);

    try {
      const result = await deleteProductAction(deleting.id);

      setNotice(result);

      if (result.success) {
        setDeleting(null);
        router.refresh();
      }
    } catch {
      setNotice({
        success: false,
        message: "Unable to delete product.",
      });
    } finally {
      setPending(false);
    }
  }

  function renderPrice(product: ProductRecord) {
    if (!product.showPrice || product.price === null) {
      return "Inquiry Only";
    }

    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: product.currency,
      maximumFractionDigits: 2,
    }).format(Number(product.price));
  }

  function renderStatus(product: ProductRecord) {
    return (
      <span
        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
          product.status === "PUBLISHED"
            ? "bg-emerald-50 text-emerald-700"
            : "bg-amber-50 text-amber-700"
        }`}
      >
        {product.status === "PUBLISHED"
          ? "Published"
          : "Draft"}
      </span>
    );
  }

  function renderActions(product: ProductRecord) {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          title="Edit product"
          aria-label={`Edit ${product.name}`}
          onClick={() => openForm(product)}
          className="rounded-lg bg-blue-50 p-2.5 text-[#203164] hover:bg-blue-100"
        >
          <Pencil size={16} />
        </button>

        {canDelete && (
          <button
            type="button"
            title="Delete product"
            aria-label={`Delete ${product.name}`}
            onClick={() => setDeleting(product)}
            className="rounded-lg bg-red-50 p-2.5 text-red-600 hover:bg-red-100"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-red-600">
            Content Management
          </p>

          <h1 className="mt-1 text-2xl font-bold text-[#0b162c] sm:text-3xl">
            Products
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your website product catalog.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openForm(null)}
          className="flex items-center gap-2 rounded-xl bg-[#203164] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0b162c]"
        >
          <Plus size={19} />
          Add Product
        </button>
      </header>

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {[
          {
            label: "Total Products",
            value: products.length,
          },
          {
            label: "Published",
            value: products.filter(
              (p) => p.status === "PUBLISHED"
            ).length,
          },
          {
            label: "Drafts",
            value: products.filter(
              (p) => p.status === "DRAFT"
            ).length,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-3 sm:p-5"
          >
            <p className="text-[11px] text-slate-500 sm:text-sm">
              {item.label}
            </p>

            <p className="mt-2 text-2xl font-bold text-[#203164]">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {notice && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl p-4 text-sm ${
            notice.success
              ? "bg-emerald-50 text-emerald-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {notice.message}

          <button
            aria-label="Dismiss message"
            onClick={() => setNotice(null)}
          >
            <X size={17} />
          </button>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="grid grid-cols-2 gap-3 border-b border-slate-200 p-4 lg:grid-cols-[1fr_220px_160px]">
          <div className="relative col-span-2 lg:col-span-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              aria-label="Search products"
              placeholder="Search products..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#203164]"
            />
          </div>

          <select
            value={category}
            onChange={(event) =>
              setCategory(event.target.value)
            }
            aria-label="Filter by category"
            className="min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-xs sm:text-sm"
          >
            <option value="">All Categories</option>

            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value)
            }
            aria-label="Filter by status"
            className="min-w-0 rounded-lg border border-slate-200 px-3 py-2.5 text-xs sm:text-sm"
          >
            <option value="">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-180 text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                {[
                  "Product",
                  "Category",
                  "Price",
                  "Status",
                  "Actions",
                ].map((label) => (
                  <th
                    key={label}
                    className="px-4 py-3 font-semibold"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filtered.map((product) => (
                <tr
                  key={product.id}
                  className="hover:bg-slate-50"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="56px"
                          className="object-contain"
                          unoptimized={product.image.startsWith("/api/media/")}
                        />
                      </div>

                      <div>
                        <p className="font-semibold text-slate-800">
                          {product.name}
                        </p>

                        <p className="text-xs text-slate-400">
                          {product.brand || product.sku || "—"}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3 text-xs text-slate-500">
                    {product.categoryName}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#203164]">
                    {renderPrice(product)}
                  </td>

                  <td className="px-4 py-3">
                    {renderStatus(product)}
                  </td>

                  <td className="px-4 py-3">
                    {renderActions(product)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="divide-y divide-slate-100 md:hidden">
          {filtered.map((product) => (
            <article
              key={product.id}
              className="p-4"
            >
              <div className="flex items-start gap-3">
                <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    sizes="80px"
                    className="object-contain"
                    unoptimized={product.image.startsWith("/api/media/")}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-[#0b162c]">
                    {product.name}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {product.categoryName}
                  </p>

                  <p className="mt-2 text-xs font-semibold text-[#203164]">
                    {renderPrice(product)}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between">
                {renderStatus(product)}
                {renderActions(product)}
              </div>
            </article>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <Package size={38} className="text-slate-300" />

            <p className="text-sm text-slate-500">
              No products found.
            </p>
          </div>
        )}

        <footer className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          Showing {filtered.length} of {products.length} products
        </footer>
      </section>

      {formOpen && (
        <ProductForm
          product={editing}
          categories={categories}
          onClose={() => setFormOpen(false)}
          onSaved={(message) => {
            setFormOpen(false);
            setNotice({ success: true, message });
            router.refresh();
          }}
        />
      )}

      {deleting && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-5 backdrop-blur-sm">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-product-title"
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={23} />
            </div>

            <h2
              id="delete-product-title"
              className="font-bold text-slate-900"
            >
              Delete Product?
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Permanently delete {deleting.name}?
              This action cannot be undone.
            </p>

            {notice && !notice.success && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {notice.message}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                disabled={pending}
                onClick={() => setDeleting(null)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm"
              >
                Cancel
              </button>

              <button
                disabled={pending}
                onClick={confirmDelete}
                className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {pending && (
                  <LoaderCircle
                    size={16}
                    className="animate-spin"
                  />
                )}

                Delete
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
