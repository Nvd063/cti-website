
"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import Image from "next/image";

import Link from "next/link";

import {
  Newspaper,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  FileText,
  Star,
  ExternalLink,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";

import BlogForm from "./BlogForm";

import {
  deleteBlogAction,
} from "@/actions/blog.actions";

import type {
  BlogRecord,
  BlogCategoryRecord,
} from "@/services/admin/blog.service";

interface Props {
  blogs: BlogRecord[];
  categories: BlogCategoryRecord[];
}

export default function BlogManager({
  blogs,
  categories,
}: Props) {
  const router = useRouter();

  const [search, setSearch] = useState("");

  const [category, setCategory] =
    useState("all");

  const [status, setStatus] =
    useState("all");

  const [formOpen, setFormOpen] =
    useState(false);

  const [editing, setEditing] =
    useState<BlogRecord | null>(null);

  const [deleting, setDeleting] =
    useState<BlogRecord | null>(null);

  const [pending, setPending] =
    useState(false);

  const [deleteError, setDeleteError] =
    useState("");

  const [notice, setNotice] =
    useState("");

  const query = search.trim().toLowerCase();

  const filtered = blogs.filter((blog) => {
    const matchesSearch =
      blog.title.toLowerCase().includes(query) ||
      blog.excerpt.toLowerCase().includes(query) ||
      blog.categoryName.toLowerCase().includes(query);

    const matchesCategory =
      category === "all" ||
      blog.categoryId === category;

    const matchesStatus =
      status === "all" ||
      blog.status === status;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesStatus
    );
  });

  const publishedCount = blogs.filter(
    (blog) => blog.status === "PUBLISHED"
  ).length;

  const draftCount = blogs.filter(
    (blog) => blog.status === "DRAFT"
  ).length;

  function openForm(blog: BlogRecord | null) {
    setEditing(blog);
    setFormOpen(true);
    setNotice("");
  }

  function handleSaved(message: string) {
    setFormOpen(false);
    setEditing(null);
    setNotice(message);

    router.refresh();
  }

  function openDelete(blog: BlogRecord) {
    setDeleting(blog);
    setDeleteError("");
    setNotice("");
  }

  async function handleDelete() {
    if (!deleting || pending) return;

    setPending(true);
    setDeleteError("");

    try {
      const result = await deleteBlogAction({
        id: deleting.id,
      });

      if (!result.success) {
        setDeleteError(result.message);
        return;
      }

      setDeleting(null);
      setNotice(result.message);

      router.refresh();
    } catch {
      setDeleteError(
        "Unable to delete blog post."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-w-0 space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-600">
            Content Management
          </p>

          <h1 className="mt-1 text-2xl font-bold text-[#0b162c] sm:text-3xl">
            Blog Posts
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Create, edit and publish website articles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openForm(null)}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#203164] px-5 py-3 text-sm font-semibold text-white"
        >
          <Plus size={19} />
          Add Blog Post
        </button>
      </header>

      {/* Summary */}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {[
          {
            label: "Total Posts",
            value: blogs.length,
            icon: Newspaper,
          },
          {
            label: "Published",
            value: publishedCount,
            icon: Eye,
          },
          {
            label: "Drafts",
            value: draftCount,
            icon: FileText,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <item.icon
              size={21}
              className="mb-3 text-[#203164]"
            />

            <p className="text-xs text-slate-500">
              {item.label}
            </p>

            <p className="mt-1 text-2xl font-bold text-[#0b162c]">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2
            size={19}
            className="shrink-0"
          />

          {notice}
        </div>
      )}

      {/* Search and Filters */}

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr]">
        <div className="relative sm:col-span-2 xl:col-span-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search blog posts..."
            aria-label="Search blog posts"
            className="w-full rounded-lg border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-[#203164]"
          />
        </div>

        <select
          value={category}
          onChange={(event) =>
            setCategory(event.target.value)
          }
          aria-label="Filter by category"
          className="min-w-0 rounded-lg border border-slate-200 bg-white p-3 text-sm outline-none"
        >
          <option value="all">
            All Categories
          </option>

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
          className="min-w-0 rounded-lg border border-slate-200 bg-white p-3 text-sm outline-none"
        >
          <option value="all">
            All Statuses
          </option>

          <option value="PUBLISHED">
            Published
          </option>

          <option value="DRAFT">
            Draft
          </option>
        </select>
      </div>

      <p className="text-xs text-slate-500">
        Showing {filtered.length} of {blogs.length} posts
      </p>

      {/* Blog Cards */}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <Newspaper
            size={32}
            className="mx-auto mb-3 text-slate-300"
          />

          <p className="text-sm text-slate-500">
            No blog posts found.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((blog) => (
            <article
              key={blog.id}
              className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                <Image
                  src={blog.image}
                  alt={blog.imageAlt || blog.title}
                  fill
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 400px"
                  className="object-cover"
                />

                <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                  <span
                    className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${
                      blog.status === "PUBLISHED"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {blog.status === "PUBLISHED"
                      ? "Published"
                      : "Draft"}
                  </span>

                  {blog.featured && (
                    <span className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-amber-600">
                      <Star size={12} />
                      Featured
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#203164]">
                    {blog.categoryName}
                  </p>

                  <span className="shrink-0 text-xs text-slate-400">
                    Order {blog.sortOrder}
                  </span>
                </div>

                <h2 className="mt-3 line-clamp-2 break-words text-base font-bold leading-snug text-[#0b162c]">
                  {blog.title}
                </h2>

                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
                  {blog.excerpt}
                </p>

                <div className="mt-4 space-y-1 text-xs text-slate-500">
                  <p className="truncate">
                    By {blog.authorName}
                  </p>

                  <p>
                    {blog.publishedAt
                      ? new Date(
                          blog.publishedAt
                        ).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          timeZone: "Asia/Karachi",
                        })
                      : "Not published yet"}
                  </p>
                </div>

                <div className="mt-auto pt-4">
                  <div className="flex items-center gap-2 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => openForm(blog)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-xs font-semibold text-[#203164] hover:bg-blue-100"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    {blog.status === "PUBLISHED" && (
                      <Link
                        href={`/blog/${blog.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`View ${blog.title}`}
                        className="rounded-lg bg-slate-100 p-2.5 text-slate-600 hover:bg-slate-200"
                      >
                        <ExternalLink size={16} />
                      </Link>
                    )}

                    <button
                      type="button"
                      aria-label={`Delete ${blog.title}`}
                      onClick={() => openDelete(blog)}
                      className="rounded-lg bg-red-50 p-2.5 text-red-600 hover:bg-red-100"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Form */}

      {formOpen && (
        <BlogForm
          blog={editing}
          categories={categories}
          nextOrder={blogs.length + 1}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      )}

      {/* Delete Confirmation */}

      {deleting && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-blog-title"
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={24} />
            </div>

            <h2
              id="delete-blog-title"
              className="text-lg font-bold text-[#0b162c]"
            >
              Delete Blog Post?
            </h2>

            <p className="mt-3 break-words text-sm leading-relaxed text-slate-500">
              Are you sure you want to delete{" "}
              <strong className="text-slate-900">
                {deleting.title}
              </strong>
              ? This action cannot be undone.
            </p>

            <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
              Remaining blog display orders will adjust
              automatically. Uploaded media will remain
              available in the media library.
            </p>

            {deleteError && (
              <p
                role="alert"
                className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {deleteError}
              </p>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={pending}
                onClick={() => setDeleting(null)}
                className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={pending}
                onClick={handleDelete}
                className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {pending && (
                  <LoaderCircle
                    size={16}
                    className="animate-spin"
                  />
                )}

                {pending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
