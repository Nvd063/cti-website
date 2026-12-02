
"use client";

import { useState, type FormEvent } from "react";
import {
  X,
  Save,
  LoaderCircle,
  ChevronDown,
  Package,
  ImagePlus,
  Wallet,
} from "lucide-react";

import { saveProductAction } from "@/actions/product.actions";
import ImageUploader from "@/components/admin/media/ImageUploader";

import type {
  ProductRecord,
  ProductCategoryOption,
} from "@/services/admin/products.service";

interface Props {
  product: ProductRecord | null;
  categories: ProductCategoryOption[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

const inputClass =
  "w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#203164] focus:ring-2 focus:ring-[#203164]/10";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-slate-600";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function ProductForm({
  product,
  categories,
  onClose,
  onSaved,
}: Props) {
  const [name, setName] = useState(product?.name ?? "");
  const [image, setImage] = useState(product?.image ?? "");

  const [price, setPrice] = useState(
    product?.price != null ? String(product.price) : ""
  );

  const [showPrice, setShowPrice] = useState(
    product?.showPrice ?? false
  );

  const [imageUploading, setImageUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const busy = pending || imageUploading;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy) return;

    setError("");

    if (!name.trim()) {
      setError("Please enter a product name.");
      return;
    }

    if (!image) {
      setError("Please upload a product image.");
      return;
    }

    const numericPrice =
      price.trim() === "" ? null : Number(price);

    if (
      numericPrice !== null &&
      (
        !Number.isFinite(numericPrice) ||
        numericPrice < 0 ||
        numericPrice > 9999999999.99
      )
    ) {
      setError("Please enter a valid product price.");
      return;
    }

    if (showPrice && numericPrice === null) {
      setError(
        "Enter a price or turn off price visibility."
      );
      return;
    }

    const slug = product?.slug || slugify(name);

    if (!slug) {
      setError("Please enter a valid product name.");
      return;
    }

    const form = new FormData(event.currentTarget);

    const value = (key: string) =>
      String(form.get(key) ?? "").trim();

    setPending(true);

    try {
      const result = await saveProductAction({
        id: product?.id,

        name: name.trim(),
        slug,

        description: value("description"),
        shortDescription: value("shortDescription"),
        categoryId: value("categoryId"),

        brand: product?.brand ?? "",
        model: product?.model ?? "",
        sku: product?.sku ?? "",

        image,

        price: numericPrice,
        showPrice,

        featured: form.get("featured") === "on",
        status: value("status"),

        sortOrder: Number(value("sortOrder")),

        whatsappMessage: value("whatsappMessage"),
        seoTitle: value("seoTitle"),
        seoDescription: value("seoDescription"),
      });

      if (!result.success) {
        setError(result.message);
        return;
      }

      onSaved(result.message);
    } catch {
      setError(
        "Unable to save product. Please try again."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center overflow-hidden bg-[#0b162c]/60 backdrop-blur-sm sm:items-center sm:p-5">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-form-title"
        className="flex h-[96dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:h-auto sm:max-h-[92dvh] sm:rounded-2xl"
      >
        {/* HEADER */}

        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="product-form-title"
              className="text-lg font-bold text-[#0b162c]"
            >
              {product ? "Edit Product" : "Add Product"}
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Manage product information and visibility.
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close product form"
            className="shrink-0 rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={21} />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          {/* SCROLLABLE FORM BODY */}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <fieldset
              disabled={pending}
              className="min-w-0 space-y-6 p-4 sm:p-6"
            >
              {/* PRODUCT IMAGE */}

              <section>
                <div className="mb-4 flex items-center gap-2">
                  <ImagePlus
                    size={19}
                    className="text-[#203164]"
                  />

                  <h3 className="font-bold text-[#203164]">
                    Product Image
                  </h3>
                </div>

                <ImageUploader
                  value={image}
                  onChange={setImage}
                  label="Main Product Image"
                  required
                  disabled={pending}
                  onBusyChange={setImageUploading}
                />
              </section>

              {/* BASIC INFORMATION */}

              <section className="border-t border-slate-200 pt-5">
                <div className="mb-4 flex items-center gap-2">
                  <Package
                    size={19}
                    className="text-[#203164]"
                  />

                  <h3 className="font-bold text-[#203164]">
                    Basic Information
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label>
                    <span className={labelClass}>
                      Product Name *
                    </span>

                    <input
                      name="name"
                      required
                      maxLength={191}
                      value={name}
                      onChange={(event) =>
                        setName(event.target.value)
                      }
                      placeholder="Enter product name"
                      className={inputClass}
                    />
                  </label>

                  <label>
                    <span className={labelClass}>
                      Category *
                    </span>

                    <select
                      name="categoryId"
                      required
                      defaultValue={
                        product?.categoryId ?? ""
                      }
                      className={inputClass}
                    >
                      <option value="">
                        Select category
                      </option>

                      {categories.map((category) => (
                        <option
                          key={category.id}
                          value={category.id}
                        >
                          {category.name}

                          {category.status === "DRAFT"
                            ? " (Draft)"
                            : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="mt-4 block">
                  <span className={labelClass}>
                    Short Description
                  </span>

                  <textarea
                    name="shortDescription"
                    rows={2}
                    placeholder="Brief product introduction"
                    defaultValue={
                      product?.shortDescription ?? ""
                    }
                    className={`${inputClass} resize-y`}
                  />
                </label>

                <label className="mt-4 block">
                  <span className={labelClass}>
                    Full Description *
                  </span>

                  <textarea
                    name="description"
                    required
                    rows={4}
                    placeholder="Enter product details and features"
                    defaultValue={
                      product?.description ?? ""
                    }
                    className={`${inputClass} resize-y`}
                  />
                </label>
              </section>

              {/* PRICING */}

              <section className="border-t border-slate-200 pt-5">
                <div className="mb-4 flex items-center gap-2">
                  <Wallet
                    size={19}
                    className="text-[#203164]"
                  />

                  <h3 className="font-bold text-[#203164]">
                    Pricing
                  </h3>
                </div>

                <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <label className="block">
                    <span className={labelClass}>
                      Product Price (PKR)
                      <span className="ml-1 font-normal text-slate-400">
                        — Optional
                      </span>
                    </span>

                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500">
                        Rs.
                      </span>

                      <input
                        type="number"
                        name="price"
                        min="0"
                        max="9999999999.99"
                        step="0.01"
                        inputMode="decimal"
                        value={price}
                        required={showPrice}
                        onChange={(event) => {
                          const nextPrice =
                            event.target.value;

                          setPrice(nextPrice);

                          if (nextPrice === "") {
                            setShowPrice(false);
                          }
                        }}
                        placeholder="Enter price"
                        className={`${inputClass} pl-12`}
                      />
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-slate-500">
                      Leave empty for quotation-based
                      products.
                    </p>
                  </label>

                  {/* PRICE VISIBILITY SWITCH */}

                  <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#203164]">
                        Display Price on Website
                      </p>

                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {showPrice
                          ? "Customers can see the product price."
                          : "Price is hidden. Customers can inquire via WhatsApp."}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-label="Display price on website"
                      aria-checked={showPrice}
                      onClick={() => {
                        if (
                          !showPrice &&
                          price.trim() === ""
                        ) {
                          setError(
                            "Please enter a price first."
                          );
                          return;
                        }

                        setError("");
                        setShowPrice(!showPrice);
                      }}
                      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                        showPrice
                          ? "bg-[#203164]"
                          : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`absolute left-1 top-1 size-5 rounded-full bg-white shadow-sm transition-transform ${
                          showPrice
                            ? "translate-x-5"
                            : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* CUSTOMER PRICE PREVIEW */}

                  <div className="rounded-lg border border-dashed border-slate-300 bg-white p-3">
                    <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">
                      Website price preview
                    </p>

                    {showPrice && price !== "" ? (
                      <p className="text-lg font-bold text-[#203164]">
                        Rs.{" "}
                        {Number(price).toLocaleString(
                          "en-PK",
                          {
                            maximumFractionDigits: 2,
                          }
                        )}
                      </p>
                    ) : (
                      <p className="text-sm font-medium text-slate-600">
                        Price hidden — WhatsApp inquiry
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* PRODUCT VISIBILITY */}

              <section className="border-t border-slate-200 pt-5">
                <h3 className="mb-4 font-bold text-[#203164]">
                  Product Visibility
                </h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label>
                    <span className={labelClass}>
                      Product Status
                    </span>

                    <select
                      name="status"
                      defaultValue={
                        product?.status ?? "DRAFT"
                      }
                      className={inputClass}
                    >
                      <option value="DRAFT">
                        Draft — Hidden
                      </option>

                      <option value="PUBLISHED">
                        Published — Visible
                      </option>
                    </select>
                  </label>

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
                        product?.sortOrder ?? 0
                      }
                      className={inputClass}
                    />
                  </label>
                </div>

                <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4">
                  <input
                    type="checkbox"
                    name="featured"
                    defaultChecked={
                      product?.featured ?? false
                    }
                    className="size-4 shrink-0 accent-[#203164]"
                  />

                  <div>
                    <p className="text-sm font-semibold text-[#203164]">
                      Featured Product
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Highlight this product in the store.
                    </p>
                  </div>
                </label>
              </section>

              {/* ADVANCED SETTINGS */}

              <details className="group rounded-xl border border-slate-200">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
                  <div>
                    <p className="text-sm font-bold text-[#203164]">
                      Advanced Settings
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Optional SEO and WhatsApp settings
                    </p>
                  </div>

                  <ChevronDown
                    size={18}
                    className="shrink-0 text-slate-500 transition-transform group-open:rotate-180"
                  />
                </summary>

                <div className="space-y-4 border-t border-slate-200 p-4">
                  <label className="block">
                    <span className={labelClass}>
                      Custom WhatsApp Message
                    </span>

                    <textarea
                      name="whatsappMessage"
                      rows={3}
                      placeholder="Leave empty to use the default inquiry message"
                      defaultValue={
                        product?.whatsappMessage ?? ""
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="block">
                    <span className={labelClass}>
                      SEO Title
                    </span>

                    <input
                      name="seoTitle"
                      placeholder="Optional search engine title"
                      defaultValue={
                        product?.seoTitle ?? ""
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="block">
                    <span className={labelClass}>
                      SEO Description
                    </span>

                    <textarea
                      name="seoDescription"
                      rows={3}
                      placeholder="Optional search engine description"
                      defaultValue={
                        product?.seoDescription ?? ""
                      }
                      className={inputClass}
                    />
                  </label>
                </div>
              </details>
            </fieldset>
          </div>

          {/* FIXED FOOTER */}

          <footer className="shrink-0 border-t border-slate-200 bg-white p-4 sm:px-6">
            {error && (
              <div
                role="alert"
                className="mb-3 rounded-lg border border-red-100 bg-red-50 p-3 text-xs font-medium text-red-700"
              >
                {error}
              </div>
            )}

            {imageUploading && (
              <div
                role="status"
                className="mb-3 flex items-center gap-2 rounded-lg bg-blue-50 p-3 text-xs font-medium text-[#203164]"
              >
                <LoaderCircle
                  size={16}
                  className="animate-spin"
                />

                Optimizing and uploading image...
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 sm:px-6"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={busy}
                className="flex items-center justify-center gap-2 rounded-lg bg-[#203164] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#16254d] disabled:cursor-not-allowed disabled:opacity-50 sm:px-6"
              >
                {busy ? (
                  <LoaderCircle
                    size={17}
                    className="shrink-0 animate-spin"
                  />
                ) : (
                  <Save
                    size={17}
                    className="shrink-0"
                  />
                )}

                {pending
                  ? "Saving..."
                  : imageUploading
                    ? "Uploading..."
                    : product
                      ? "Save Changes"
                      : "Save Product"}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}
