"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  Layers,
  Package,
  Newspaper,
  Plus,
  Search,
  Pencil,
  Trash2,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import CategoryForm from "./CategoryForm";

import { deleteCategoryAction } from "@/actions/category.actions";

import type {
  CategoryRecord,
  CategoryType,
} from "@/services/admin/categories.service";

interface Props {
  productCategories: CategoryRecord[];
  blogCategories: CategoryRecord[];
}

export default function CategoriesManager({
  productCategories,
  blogCategories,
}: Props) {
  const router = useRouter();

  const [type, setType] = useState<CategoryType>("product");

  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const [editing, setEditing] = useState<CategoryRecord | null>(null);

  const [deleting, setDeleting] = useState<CategoryRecord | null>(null);

  const [targetCategoryId, setTargetCategoryId] = useState("");

  const [deleteError, setDeleteError] = useState("");

  const [pending, setPending] = useState(false);

  const [notice, setNotice] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const categories = type === "product" ? productCategories : blogCategories;

  const filtered = categories.filter((category) =>
    category.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const destinationCategories = categories.filter(
    (category) =>
      category.id !== deleting?.id &&
      (type === "blog" || category.status === "PUBLISHED"),
  );

  const itemLabel = type === "product" ? "products" : "blog posts";

  function openDeleteModal(category: CategoryRecord) {
    setTargetCategoryId("");
    setDeleteError("");
    setNotice(null);
    setDeleting(category);
  }

  function closeDeleteModal() {
    if (pending) return;

    setDeleting(null);
    setTargetCategoryId("");
    setDeleteError("");
  }

  function changeTab(nextType: CategoryType) {
    setType(nextType);
    setSearch("");
    setNotice(null);
  }

  function openForm(category: CategoryRecord | null) {
    setEditing(category);
    setFormOpen(true);
    setNotice(null);
  }

  function handleSaved(message: string) {
    setFormOpen(false);
    setEditing(null);
    setNotice({ success: true, message });

    router.refresh();
  }

  async function handleDelete() {
    if (!deleting || pending) return;

    if (deleting.itemCount > 0 && !targetCategoryId) {
      setDeleteError("Please select a destination category.");
      return;
    }

    setPending(true);
    setDeleteError("");

    try {
      const result = await deleteCategoryAction({
        id: deleting.id,
        type,
        targetCategoryId: targetCategoryId || undefined,
      });

      if (!result.success) {
        setDeleteError(result.message);
        router.refresh();
        return;
      }

      setNotice({
        success: true,
        message: result.message,
      });

      setDeleting(null);
      setTargetCategoryId("");
      setDeleteError("");

      router.refresh();
    } catch {
      setDeleteError("Unable to delete category. Please try again.");
    } finally {
      setPending(false);
    }
  }

  function renderStatus(category: CategoryRecord) {
    if (!category.status) {
      return <span className="text-xs text-slate-400">—</span>;
    }

    return (
      <span
        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
          category.status === "PUBLISHED"
            ? "bg-emerald-50 text-emerald-700"
            : "bg-amber-50 text-amber-700"
        }`}
      >
        {category.status === "PUBLISHED" ? "Published" : "Draft"}
      </span>
    );
  }

  function renderActions(category: CategoryRecord) {
    return (
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => openForm(category)}
          aria-label={`Edit ${category.name}`}
          className="rounded-lg bg-blue-50 p-2.5 text-[#203164] transition-colors hover:bg-blue-100"
        >
          <Pencil size={16} />
        </button>

        <button
          type="button"
          title={
            category.itemCount > 0
              ? "Transfer items and delete category"
              : "Delete category"
          }
          aria-label={`Delete ${category.name}`}
          onClick={() => openDeleteModal(category)}
          className="rounded-lg bg-red-50 p-2.5 text-red-600 transition-colors hover:bg-red-100"
        >
          <Trash2 size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-5">
      {/* PAGE HEADER */}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-600">
            Content Management
          </p>

          <h1 className="mt-1 text-2xl font-bold text-[#0b162c] sm:text-3xl">
            Categories
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Organize products and blog posts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openForm(null)}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#203164] px-5 py-3 text-sm font-semibold text-white hover:bg-[#16254d]"
        >
          <Plus size={19} />
          Add Category
        </button>
      </header>

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => changeTab("product")}
          aria-pressed={type === "product"}
          className={`rounded-xl border bg-white p-4 text-left shadow-sm sm:p-5 ${
            type === "product"
              ? "border-[#203164] ring-1 ring-[#203164]"
              : "border-slate-200"
          }`}
        >
          <Package size={23} className="mb-3 text-blue-600" />

          <p className="text-xs text-slate-500 sm:text-sm">
            Product Categories
          </p>

          <p className="mt-1 text-2xl font-bold text-[#0b162c]">
            {productCategories.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => changeTab("blog")}
          aria-pressed={type === "blog"}
          className={`rounded-xl border bg-white p-4 text-left shadow-sm sm:p-5 ${
            type === "blog"
              ? "border-[#203164] ring-1 ring-[#203164]"
              : "border-slate-200"
          }`}
        >
          <Newspaper size={23} className="mb-3 text-emerald-600" />

          <p className="text-xs text-slate-500 sm:text-sm">Blog Categories</p>

          <p className="mt-1 text-2xl font-bold text-[#0b162c]">
            {blogCategories.length}
          </p>
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-xl p-4 text-sm ${
            notice.success
              ? "bg-emerald-50 text-emerald-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {notice.success ? (
            <CheckCircle2 size={19} className="shrink-0" />
          ) : (
            <AlertCircle size={19} className="shrink-0" />
          )}

          {notice.message}
        </div>
      )}

      {/* CATEGORY LIST */}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="space-y-4 border-b border-slate-200 p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 sm:inline-grid">
            {(["product", "blog"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => changeTab(tab)}
                aria-pressed={type === tab}
                className={`rounded-md px-3 py-2.5 text-xs font-semibold transition sm:px-5 sm:text-sm ${
                  type === tab
                    ? "bg-white text-[#203164] shadow-sm"
                    : "text-slate-500"
                }`}
              >
                {tab === "product" ? "Product Categories" : "Blog Categories"}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search categories"
                placeholder="Search categories..."
                className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#203164]"
              />
            </div>

            <p className="text-xs text-slate-500">
              {filtered.length} categories
            </p>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <Layers size={40} className="mb-4 text-slate-300" />

            <p className="font-semibold text-[#203164]">No categories found</p>

            <p className="mt-1 text-sm text-slate-500">
              Add a category or change your search.
            </p>
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE */}

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Category Name</th>

                    <th className="px-4 py-4">
                      {type === "product" ? "Products" : "Blog Posts"}
                    </th>

                    {type === "product" && (
                      <th className="px-4 py-4">Status</th>
                    )}

                    <th className="px-4 py-4">Order</th>

                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filtered.map((category) => (
                    <tr key={category.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#203164]">
                            <Layers size={19} />
                          </div>

                          <div className="min-w-0">
                            <p className="font-semibold text-[#0b162c]">
                              {category.name}
                            </p>

                            {category.description && (
                              <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                                {category.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 font-medium text-slate-700">
                        {category.itemCount}
                      </td>

                      {type === "product" && (
                        <td className="px-4 py-4">{renderStatus(category)}</td>
                      )}

                      <td className="px-4 py-4 text-slate-500">
                        {category.sortOrder}
                      </td>

                      <td className="px-5 py-4">{renderActions(category)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MOBILE CARDS */}

            <div className="divide-y divide-slate-100 md:hidden">
              {filtered.map((category) => (
                <article key={category.id} className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#203164]">
                      <Layers size={19} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-sm font-bold text-[#0b162c]">
                        {category.name}
                      </h3>

                      {category.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                          {category.description}
                        </p>
                      )}
                    </div>

                    {type === "product" && renderStatus(category)}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="space-y-1 text-xs text-slate-500">
                      <p>
                        {category.itemCount}{" "}
                        {type === "product" ? "products" : "posts"}
                      </p>

                      <p>Display order: {category.sortOrder}</p>
                    </div>

                    {renderActions(category)}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {/* ADD / EDIT MODAL */}

      {formOpen && (
        <CategoryForm
          type={type}
          category={editing}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      )}

      {/* DELETE CONFIRMATION */}

      {deleting && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-category-title"
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            {/* Modal Header */}

            <div className="flex items-start gap-4 border-b border-slate-100 p-5 sm:p-6">
              <div className="shrink-0 rounded-xl bg-red-50 p-3 text-red-600">
                <Trash2 size={24} />
              </div>

              <div className="min-w-0">
                <h2
                  id="delete-category-title"
                  className="text-xl font-bold text-slate-900"
                >
                  Delete Category
                </h2>

                <p className="mt-1 break-words text-sm text-slate-500">
                  {deleting.name}
                </p>
              </div>
            </div>

            {/* Modal Body */}

            <div className="space-y-5 p-5 sm:p-6">
              {deleting.itemCount > 0 ? (
                <>
                  {/* Linked Items Warning */}

                  <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <AlertCircle
                      size={20}
                      className="mt-0.5 shrink-0 text-amber-600"
                    />

                    <div>
                      <p className="text-sm font-semibold text-amber-900">
                        This category contains {deleting.itemCount} {itemLabel}.
                      </p>

                      <p className="mt-1 text-sm leading-relaxed text-amber-700">
                        Transfer the linked items to another category before
                        deleting this category.
                      </p>
                    </div>
                  </div>

                  {/* Destination Category */}

                  <div>
                    <label
                      htmlFor="target-category"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Transfer {itemLabel} to *
                    </label>

                    <select
                      id="target-category"
                      value={targetCategoryId}
                      disabled={pending}
                      onChange={(event) => {
                        setTargetCategoryId(event.target.value);
                        setDeleteError("");
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#203164] focus:ring-2 focus:ring-[#203164]/10 disabled:opacity-60"
                    >
                      <option value="">Select destination category</option>

                      {destinationCategories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>

                    {destinationCategories.length === 0 && (
                      <p className="mt-2 text-xs leading-relaxed text-red-600">
                        No eligible destination category is available. Create
                        another category before continuing.
                      </p>
                    )}
                  </div>

                  {/* Data Protection Information */}

                  <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-emerald-700">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0" />

                    <p className="text-xs leading-relaxed">
                      All linked {itemLabel} will be preserved and transferred
                      to the selected category. No linked items will be deleted.
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-sm leading-relaxed text-slate-600">
                  Are you sure you want to permanently delete{" "}
                  <strong className="text-slate-900">{deleting.name}</strong>?
                  This action cannot be undone.
                </p>
              )}

              {/* Automatic Ordering */}

              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs leading-relaxed text-slate-500">
                  Remaining category display orders will be automatically
                  adjusted after deletion.
                </p>
              </div>

              {/* Error Message */}

              {deleteError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  <AlertCircle size={18} className="shrink-0" />

                  {deleteError}
                </div>
              )}
            </div>

            {/* Modal Footer */}

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 p-5 sm:flex-row sm:justify-end sm:p-6">
              <button
                type="button"
                disabled={pending}
                onClick={closeDeleteModal}
                className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={
                  pending || (deleting.itemCount > 0 && !targetCategoryId)
                }
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {pending ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <Trash2 size={17} />
                )}

                {pending
                  ? "Processing..."
                  : deleting.itemCount > 0
                    ? "Move & Delete"
                    : "Delete Category"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
