
import { Suspense } from "react";

import { requireAdmin } from "@/lib/permissions";

import { getAdminBlogs } from "@/services/admin/blog.service";

import BlogManager from "@/components/admin/blog/BlogManager";

export const instant = false;

async function BlogContent() {
  await requireAdmin();

  const { blogs, categories } =
    await getAdminBlogs();

  return (
    <BlogManager
      blogs={blogs}
      categories={categories}
    />
  );
}

export default function AdminBlogPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading blog posts...
        </div>
      }
    >
      <BlogContent />
    </Suspense>
  );
}
