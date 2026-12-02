
import Link from "next/link";
import {
  Package,
  Wrench,
  Newspaper,
  Layers,
  Building2,
  BriefcaseBusiness,
  ArrowUpRight,
  Activity,
  ShieldCheck,
  Globe,
  CheckCircle2,
} from "lucide-react";

import { getDashboardData } from "@/services/admin/dashboard.service";

export const instant = false;

export default async function AdminDashboardPage() {
  const { admin, stats, activities } = await getDashboardData();

  const cards = [
    {
      title: "Total Products",
      value: stats.products,
      detail: `${stats.publishedProducts} published`,
      icon: Package,
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Services",
      value: stats.services,
      detail: `${stats.solutions} subservices`,
      icon: Wrench,
      color: "bg-violet-50 text-violet-600",
    },
    {
      title: "Blog Posts",
      value: stats.blogPosts,
      detail: `${stats.publishedBlogs} published`,
      icon: Newspaper,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Categories",
      value: stats.categories,
      detail: "Product categories",
      icon: Layers,
      color: "bg-orange-50 text-orange-600",
    },
    {
      title: "Partner Brands",
      value: stats.partners,
      detail: "Registered partners",
      icon: Building2,
      color: "bg-cyan-50 text-cyan-600",
    },
    {
      title: "Portfolio Projects",
      value: stats.projects,
      detail: "Project records",
      icon: BriefcaseBusiness,
      color: "bg-rose-50 text-rose-600",
    },
  ];

  const publication = [
    {
      label: "Products",
      total: Number(stats.products),
      published: Number(stats.publishedProducts),
    },
    {
      label: "Services",
      total: Number(stats.services),
      published: Number(stats.publishedServices),
    },
    {
      label: "Blog Posts",
      total: Number(stats.blogPosts),
      published: Number(stats.publishedBlogs),
    },
  ];

  return (
    <div className="mx-auto max-w-400 space-y-6">
      <div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-red-600">
          Administration Overview
        </p>

        <h1 className="text-2xl font-bold text-[#0b162c] sm:text-3xl">
          Dashboard
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Monitor and manage your website from one place.
        </p>
      </div>

      <section className="relative overflow-hidden rounded-2xl bg-linear-to-br from-[#0b162c] to-[#203164] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full border-40 border-white/5" />

        <div className="relative">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs">
            <span className="size-2 rounded-full bg-emerald-400" />
            Database connected
          </div>

          <h2 className="text-xl font-bold sm:text-3xl">
            Welcome, {admin.name}
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
            Your CTI website management control center.
            Manage products, services, content and company information.
          </p>

          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#203164] hover:bg-slate-100"
          >
            <Globe size={17} />
            View Website
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <article
              key={card.title}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className={`mb-4 flex size-10 items-center justify-center rounded-xl ${card.color}`}>
                <Icon size={21} />
              </div>

              <p className="text-xs font-medium text-slate-500">
                {card.title}
              </p>

              <p className="mt-1 text-3xl font-bold tabular-nums text-[#0b162c]">
                {Number(card.value).toLocaleString()}
              </p>

              <p className="mt-2 text-[11px] text-slate-400">
                {card.detail}
              </p>
            </article>
          );
        })}
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="mb-6 flex items-center gap-3">
            <Activity size={21} className="text-[#203164]" />
            <div>
              <h2 className="font-bold text-[#0b162c]">
                Content Overview
              </h2>
              <p className="text-xs text-slate-500">
                Published content across your website
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {publication.map((item) => {
              const percent = item.total
                ? Math.round((item.published / item.total) * 100)
                : 0;

              return (
                <div key={item.label}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-medium text-slate-700">
                      {item.label}
                    </span>
                    <span className="text-xs text-slate-500">
                      {item.published} / {item.total} published
                    </span>
                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#203164]"
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  <p className="mt-1 text-right text-[11px] text-slate-400">
                    {percent}%
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <ShieldCheck size={23} className="text-emerald-600" />
            <h2 className="font-bold text-[#0b162c]">
              System Overview
            </h2>
          </div>

          <div className="space-y-4">
            {[
              "Database Connected",
              "Authenticated Session",
              "Account Active",
              "Inactivity Protection Configured",
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-3 rounded-lg bg-slate-50 p-3"
              >
                <CheckCircle2
                  size={18}
                  className="shrink-0 text-emerald-600"
                />
                <span className="text-xs font-medium text-slate-700">
                  {item}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {admin.role === "SUPER_ADMIN" && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <h2 className="font-bold text-[#0b162c]">
              Recent Activity
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Latest administrative actions
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-150 text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Administrator</th>
                  <th className="px-5 py-3 font-semibold">Action</th>
                  <th className="px-5 py-3 font-semibold">Description</th>
                  <th className="px-5 py-3 font-semibold">Date & Time (PKT)</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {activities.map((activity) => (
                  <tr key={activity.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-medium text-slate-700">
                      {activity.adminName ?? "System"}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600">
                        {activity.action}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-slate-500">
                      {activity.description ?? activity.entity}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                      {new Date(activity.createdAt).toLocaleString(
                        "en-PK",
                        {
                          timeZone: "Asia/Karachi",
                          dateStyle: "medium",
                          timeStyle: "short",
                        }
                      )}
                    </td>
                  </tr>
                ))}

                {activities.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="p-8 text-center text-sm text-slate-400"
                    >
                      No activity recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <footer className="py-2 text-center text-xs text-slate-400">
        CTI System & Solutions — Administration Portal
      </footer>
    </div>
  );
}
