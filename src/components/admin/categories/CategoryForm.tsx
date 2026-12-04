
"use client";

import { useState, type FormEvent } from "react";
import { X, Save, LoaderCircle } from "lucide-react";

import { saveCategoryAction } from "@/actions/category.actions";

import type {
  CategoryRecord,
  CategoryType,
} from "@/services/admin/categories.service";

interface Props {
  type: CategoryType;
  category: CategoryRecord | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#203164] focus:ring-2 focus:ring-[#203164]/10";

const labelClass =
  "mb-2 block text-xs font-semibold text-slate-600";

export default function CategoryForm({
  type,
  category,
  onClose,
  onSaved,
}: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (pending) return;

    const form = new FormData(event.currentTarget);

    setPending(true);
    setError("");

    try {
      const result = await saveCategoryAction({
        id: category?.id,
        type,
        name: String(form.get("name") ?? ""),
        description: String(
          form.get("description") ?? ""
        ),
        status: String(
          form.get("status") ?? "PUBLISHED"
        ),
        sortOrder: Number(
          form.get("sortOrder") ?? 0
        ),
      });

      if (!result.success) {
        setError(result.message);
        return;
      }

      onSaved(result.message);
    } catch {
      setError("Unable to save category.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0b162c]/60 backdrop-blur-sm sm:items-center sm:p-5">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-form-title"
        className="flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-slate-200 p-5">
          <div>
            <h2
              id="category-form-title"
              className="text-lg font-bold text-[#0b162c]"
            >
              {category ? "Edit" : "Add"}{" "}
              {type === "product" ? "Product" : "Blog"}{" "}
              Category
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Organize your website content.
            </p>
          </div>

          <button
            type="button"
            disabled={pending}
            onClick={onClose}
            aria-label="Close category form"
            className="rounded-lg p-2 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto">
            <fieldset
              disabled={pending}
              className="min-w-0 space-y-5 p-5"
            >
              <label className="block">
                <span className={labelClass}>
                  Category Name *
                </span>

                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={150}
                  defaultValue={category?.name ?? ""}
                  placeholder="Enter category name"
                  className={inputClass}
                />
              </label>

              {type === "product" && (
                <label className="block">
                  <span className={labelClass}>
                    Description — Optional
                  </span>

                  <textarea
                    name="description"
                    rows={3}
                    maxLength={2000}
                    defaultValue={
                      category?.description ?? ""
                    }
                    placeholder="Brief category description"
                    className={inputClass}
                  />
                </label>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                {type === "product" && (
                  <label>
                    <span className={labelClass}>
                      Status
                    </span>

                    <select
                      name="status"
                      defaultValue={
                        category?.status ?? "PUBLISHED"
                      }
                      className={inputClass}
                    >
                      <option value="PUBLISHED">
                        Published
                      </option>

                      <option value="DRAFT">
                        Draft
                      </option>
                    </select>
                  </label>
                )}

                <label>
                  <span className={labelClass}>
                    Display Order
                  </span>

                  <input
                    type="number"
                    name="sortOrder"
                    min="0"
                    max="99999"
                    defaultValue={
                      category?.sortOrder ?? 0
                    }
                    className={inputClass}
                  />
                </label>
              </div>

              <p className="rounded-lg bg-blue-50 p-3 text-xs leading-relaxed text-blue-700">
                The category URL is generated
                automatically. Lower display order
                numbers appear first.
              </p>
            </fieldset>
          </div>

          <footer className="shrink-0 border-t border-slate-200 p-4">
            {error && (
              <p
                role="alert"
                className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
              <button
                type="button"
                disabled={pending}
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={pending}
                className="flex items-center justify-center gap-2 rounded-lg bg-[#203164] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {pending ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <Save size={17} />
                )}

                {pending ? "Saving..." : "Save Category"}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}
