
"use client";

import {
  useState,
  type FormEvent,
} from "react";

import {
  X,
  Save,
  LoaderCircle,
  ChevronDown,
} from "lucide-react";

import ImageUploader from "@/components/admin/media/ImageUploader";

import BlogContentEditor from "./BlogContentEditor";

import { saveBlogAction } from "@/actions/blog.actions";

import type {
  BlogRecord,
  BlogCategoryRecord,
} from "@/services/admin/blog.service";

import type {
  BlogContentInput,
} from "@/lib/validations/blog";

interface Props {
  blog: BlogRecord | null;
  categories: BlogCategoryRecord[];
  nextOrder: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const inputClass =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none focus:border-[#203164] focus:ring-2 focus:ring-[#203164]/10";

const labelClass =
  "mb-2 block text-xs font-semibold text-slate-600";

export default function BlogForm({
  blog,
  categories,
  nextOrder,
  onClose,
  onSaved,
}: Props) {
  const [image, setImage] =
    useState(blog?.image ?? "");

  const [authorImage, setAuthorImage] =
    useState(blog?.authorImage ?? "");

  const [content, setContent] =
    useState<BlogContentInput[]>(
      blog?.content ?? []
    );

  const [imageBusy, setImageBusy] =
    useState(false);

  const [authorBusy, setAuthorBusy] =
    useState(false);

  const [contentBusy, setContentBusy] =
    useState(false);

  const [pending, setPending] =
    useState(false);

  const [error, setError] =
    useState("");

  const busy =
    pending ||
    imageBusy ||
    authorBusy ||
    contentBusy;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy) return;

    const form = new FormData(
      event.currentTarget
    );

    const value = (key: string) =>
      String(form.get(key) ?? "").trim();

    if (!image) {
      setError("Please upload a featured image.");
      return;
    }

    const cleanedContent = content.map(
      (block) => ({
        ...block,

        ...(block.type === "list"
          ? {
              items: (block.items ?? [])
                .map((item) => item.trim())
                .filter(Boolean),
            }
          : {}),
      })
    );

    const payload = {
      id: blog?.id,

      title: value("title"),
      excerpt: value("excerpt"),
      categoryId: value("categoryId"),

      image,
      imageAlt: value("imageAlt"),

      content: cleanedContent,

      authorName: value("authorName"),
      authorDesignation: value("authorDesignation"),
      authorImage,

      tags: value("tags")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),

      featured: form.get("featured") === "on",

      status: value("status"),

      sortOrder: Number(value("sortOrder")),

      seoTitle: value("seoTitle"),
      seoDescription: value("seoDescription"),

      confirmShift: false,
    };

    setPending(true);
    setError("");

    try {
      let result = await saveBlogAction(payload);

      if (result.requiresConfirmation) {
        if (!window.confirm(result.message)) {
          return;
        }

        result = await saveBlogAction({
          ...payload,
          confirmShift: true,
        });
      }

      if (!result.success) {
        setError(result.message);
        return;
      }

      onSaved(result.message);
    } catch {
      setError(
        "Unable to save blog post. Please try again."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-5">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="blog-form-title"
        className="flex h-[96dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:h-auto sm:max-h-[94dvh] sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-slate-200 p-4 sm:p-6">
          <div>
            <h2
              id="blog-form-title"
              className="text-lg font-bold text-[#0b162c]"
            >
              {blog ? "Edit Blog Post" : "Add Blog Post"}
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Manage blog content and publishing settings.
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close blog form"
            className="rounded-lg p-2 hover:bg-slate-100"
          >
            <X size={22} />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <fieldset
              disabled={pending}
              className="min-w-0 space-y-6 p-4 sm:p-6"
            >
              {/* Featured Image */}

              <section className="space-y-4">
                <h3 className="font-bold text-[#203164]">
                  Featured Image
                </h3>

                <ImageUploader
                  value={image}
                  onChange={setImage}
                  label="Blog Cover Image"
                  required
                  disabled={busy && !imageBusy}
                  onBusyChange={setImageBusy}
                />

                <p className="text-xs font-medium text-blue-700">
                  Recommended: 1200 × 750 px — WebP
                </p>

                <label className="block">
                  <span className={labelClass}>
                    Image Alt Text
                  </span>

                  <input
                    name="imageAlt"
                    maxLength={191}
                    defaultValue={blog?.imageAlt ?? ""}
                    placeholder="Describe the image for SEO"
                    className={inputClass}
                  />
                </label>
              </section>

              {/* Basic Information */}

              <section className="space-y-4 border-t border-slate-200 pt-5">
                <h3 className="font-bold text-[#203164]">
                  Basic Information
                </h3>

                <label className="block">
                  <span className={labelClass}>
                    Blog Title *
                  </span>

                  <input
                    name="title"
                    required
                    maxLength={191}
                    defaultValue={blog?.title ?? ""}
                    placeholder="Enter blog title"
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>
                    Category *
                  </span>

                  <select
                    name="categoryId"
                    required
                    defaultValue={
                      blog?.categoryId ?? ""
                    }
                    className={inputClass}
                  >
                    <option value="">
                      Select blog category
                    </option>

                    {categories.map((category) => (
                      <option
                        key={category.id}
                        value={category.id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>

                {categories.length === 0 && (
                  <p className="text-xs text-red-600">
                    Create a blog category in Categories first.
                  </p>
                )}

                <label className="block">
                  <span className={labelClass}>
                    Short Description / Excerpt *
                  </span>

                  <textarea
                    name="excerpt"
                    rows={4}
                    required
                    maxLength={2000}
                    defaultValue={blog?.excerpt ?? ""}
                    placeholder="Write a short summary of the blog"
                    className={inputClass}
                  />
                </label>
              </section>

              {/* Content Editor */}

              <section className="space-y-4 border-t border-slate-200 pt-5">
                <div>
                  <h3 className="font-bold text-[#203164]">
                    Blog Content
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Add and arrange content blocks without coding.
                  </p>
                </div>

                <BlogContentEditor
                  value={content}
                  onChange={setContent}
                  disabled={
                    pending ||
                    imageBusy ||
                    authorBusy
                  }
                  onBusyChange={setContentBusy}
                />
              </section>

              {/* Author Information */}

              <details className="group rounded-xl border border-slate-200">
                <summary className="flex cursor-pointer list-none items-center justify-between p-4">
                  <span className="text-sm font-bold text-[#203164]">
                    Author Information
                  </span>

                  <ChevronDown
                    size={18}
                    className="transition-transform group-open:rotate-180"
                  />
                </summary>

                <div className="space-y-4 border-t border-slate-200 p-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label>
                      <span className={labelClass}>
                        Author Name *
                      </span>

                      <input
                        name="authorName"
                        maxLength={191}
                        defaultValue={
                          blog?.authorName ??
                          "CTI System & Solutions"
                        }
                        className={inputClass}
                      />
                    </label>

                    <label>
                      <span className={labelClass}>
                        Designation
                      </span>

                      <input
                        name="authorDesignation"
                        maxLength={191}
                        defaultValue={
                          blog?.authorDesignation ?? ""
                        }
                        placeholder="Optional designation"
                        className={inputClass}
                      />
                    </label>
                  </div>

                  <ImageUploader
                    value={authorImage}
                    onChange={setAuthorImage}
                    label="Author Image — Optional"
                    disabled={busy && !authorBusy}
                    onBusyChange={setAuthorBusy}
                  />
                </div>
              </details>

              {/* Publishing */}

              <section className="space-y-4 border-t border-slate-200 pt-5">
                <h3 className="font-bold text-[#203164]">
                  Publishing Settings
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    <span className={labelClass}>
                      Status
                    </span>

                    <select
                      name="status"
                      defaultValue={
                        blog?.status ?? "DRAFT"
                      }
                      className={inputClass}
                    >
                      <option value="DRAFT">
                        Draft
                      </option>

                      <option value="PUBLISHED">
                        Published
                      </option>
                    </select>
                  </label>

                  <label>
                    <span className={labelClass}>
                      Display Order
                    </span>

                    <input
                      name="sortOrder"
                      type="number"
                      min="1"
                      max="99999"
                      required
                      defaultValue={
                        blog?.sortOrder ?? nextOrder
                      }
                      className={inputClass}
                    />
                  </label>
                </div>

                <label className="block">
                  <span className={labelClass}>
                    Tags
                  </span>

                  <input
                    name="tags"
                    defaultValue={
                      blog?.tags.join(", ") ?? ""
                    }
                    placeholder="Fire Safety, Security, Automation"
                    className={inputClass}
                  />

                  <span className="mt-2 block text-xs text-slate-500">
                    Separate each tag with a comma.
                  </span>
                </label>

                <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4">
                  <input
                    name="featured"
                    type="checkbox"
                    defaultChecked={
                      blog?.featured ?? false
                    }
                    className="size-4 accent-[#203164]"
                  />

                  <div>
                    <p className="text-sm font-semibold">
                      Featured Blog Post
                    </p>

                    <p className="text-xs text-slate-500">
                      Include in featured blog sections.
                    </p>
                  </div>
                </label>
              </section>

              {/* SEO */}

              <details className="group rounded-xl border border-slate-200">
                <summary className="flex cursor-pointer list-none items-center justify-between p-4">
                  <span className="text-sm font-bold text-[#203164]">
                    Advanced SEO Settings
                  </span>

                  <ChevronDown
                    size={18}
                    className="transition-transform group-open:rotate-180"
                  />
                </summary>

                <div className="space-y-4 border-t border-slate-200 p-4">
                  <label className="block">
                    <span className={labelClass}>
                      SEO Title
                    </span>

                    <input
                      name="seoTitle"
                      maxLength={191}
                      defaultValue={
                        blog?.seoTitle ?? ""
                      }
                      placeholder="Optional search engine title"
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
                      maxLength={500}
                      defaultValue={
                        blog?.seoDescription ?? ""
                      }
                      className={inputClass}
                    />
                  </label>
                </div>
              </details>
            </fieldset>
          </div>

          <footer className="shrink-0 border-t border-slate-200 p-4 sm:px-6">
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
                disabled={busy}
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={
                  busy ||
                  categories.length === 0
                }
                className="flex items-center justify-center gap-2 rounded-xl bg-[#203164] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <Save size={17} />
                )}

                {pending
                  ? "Saving..."
                  : busy
                    ? "Uploading..."
                    : "Save Blog"}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}
