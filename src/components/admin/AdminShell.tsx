"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Package,
  Layers,
  Wrench,
  Newspaper,
  Images,
  Globe,
  Settings,
  Users,
  History,
  Menu,
  X,
  LogOut,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
} from "lucide-react";

import { logoutAction } from "@/actions/auth.actions";

const navigation = [
  // {
  //   label: "Overview",
  //   items: [
  //     {
  //       name: "Products",
  //       href: "/admin/products",
  //       icon: Package,
  //       ready: true,
  //     },
  //   ],
  // },
  {
    label: "Content Management",
    items: [
      {
        name: "Products",
        href: "/admin/products",
        icon: Package,
        ready: true,
      },
      {
        name: "Categories",
        href: "/admin/categories",
        icon: Layers,
        ready: true,
      },
      {
        name: "Services",
        href: "/admin/services",
        icon: Wrench,
        ready: true,
      },
      {
        name: "Blog Posts",
        href: "/admin/blog",
        icon: Newspaper,
        ready: true,
      },
      {
        name: "Website Content",
        href: "/admin/content",
        icon: Globe,
        ready: true,
      },
      {
        name: "Media Library",
        href: "/admin/media",
        icon: Images,
        ready: true,
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        name: "Settings",
        href: "/admin/settings",
        icon: Settings,
        ready: true,
      },
      {
        name: "Activity Logs",
        href: "/admin/activity-logs",
        icon: History,
        ready: true,
        superOnly: true,
      },
      {
        name: "Admin Users",
        href: "/admin/admin-users",
        icon: Users,
        ready: true,
        superOnly: true,
      },
    ],
  },
];

interface AdminShellProps {
  children: ReactNode;
  admin: {
    name: string;
    email: string;
    role: string;
  };
}

export default function AdminShell({ children, admin }: AdminShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-[#f4f6fa]">
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#0b162c] text-white transition-all duration-300
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
          ${collapsed ? "lg:w-20" : "lg:w-64"}`}
      >
        <div className="flex h-20 shrink-0 items-center gap-3 border-b border-white/10 px-4">
          <Image
            src="/images/logo/cti-logo.jpg"
            alt="CTI"
            width={48}
            height={48}
            className="rounded-lg bg-white object-contain"
          />

          <div className={collapsed ? "lg:hidden" : ""}>
            <p className="text-sm font-bold">CTI Admin</p>
            <p className="text-xs text-slate-400">Control Center</p>
          </div>

          <button
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
            className="ml-auto lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          {navigation.map((group) => (
            <div key={group.label} className="mb-6">
              <p
                className={`mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500
                ${collapsed ? "lg:hidden" : ""}`}
              >
                {group.label}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  if (
                    "superOnly" in item &&
                    item.superOnly &&
                    admin.role !== "SUPER_ADMIN"
                  ) {
                    return null;
                  }

                  const Icon = item.icon;
                  const active =
                    pathname === item.href ||
                    (item.href !== "/admin" &&
                      pathname.startsWith(item.href + "/"));

                  const ready = "ready" in item && item.ready;

                  const content = (
                    <>
                      <Icon size={19} className="shrink-0" />
                      <span className={collapsed ? "lg:hidden" : ""}>
                        {item.name}
                      </span>
                    </>
                  );

                  return ready ? (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={item.name}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition
                        ${
                          active
                            ? "bg-[#203164] text-white"
                            : "text-slate-300 hover:bg-white/10"
                        }
                        ${collapsed ? "lg:justify-center" : ""}`}
                    >
                      {content}
                    </Link>
                  ) : (
                    <div
                      key={item.href}
                      title={`${item.name} — Coming soon`}
                      aria-disabled="true"
                      className={`flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-500
                        ${collapsed ? "lg:justify-center" : ""}`}
                    >
                      {content}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <form action={logoutAction}>
            <button
              type="submit"
              title="Sign Out"
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-red-400 hover:bg-red-500/10
                ${collapsed ? "lg:justify-center" : ""}`}
            >
              <LogOut size={19} />
              <span className={collapsed ? "lg:hidden" : ""}>Sign Out</span>
            </button>
          </form>
        </div>
      </aside>

      <div
        className={`transition-all duration-300
          ${collapsed ? "lg:pl-20" : "lg:pl-64"}`}
      >
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
            >
              <Menu size={22} />
            </button>

            <button
              aria-label="Toggle sidebar"
              onClick={() => setCollapsed(!collapsed)}
              className="hidden rounded-lg p-2 hover:bg-slate-100 lg:block"
            >
              {collapsed ? (
                <PanelLeftOpen size={21} />
              ) : (
                <PanelLeftClose size={21} />
              )}
            </button>

            <span className="text-sm font-semibold text-[#203164]">
              Administration
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              title="View Website"
              className="flex items-center gap-2 text-sm text-slate-500 hover:text-[#203164]"
            >
              <ExternalLink size={17} />
              <span className="hidden sm:inline">View Website</span>
            </Link>

            <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
              <div className="flex size-9 items-center justify-center rounded-xl bg-[#203164] text-white">
                <ShieldCheck size={20} />
              </div>

              <div className="hidden md:block">
                <p className="text-xs font-semibold text-slate-800">
                  {admin.name}
                </p>
                <p className="text-[10px] text-slate-500">
                  {admin.role.replaceAll("_", " ")}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
