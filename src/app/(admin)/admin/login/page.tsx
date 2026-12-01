
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import {
  ShieldCheck,
  LayoutDashboard,
  Database,
  Settings2,
  ArrowLeft,
} from "lucide-react";

import LoginForm from "@/components/admin/auth/LoginForm";

export const metadata: Metadata = {
  title: "Admin Login | CTI System & Solutions",
  robots: {
    index: false,
    follow: false,
  },
};

const features = [
  {
    icon: LayoutDashboard,
    title: "Centralized Management",
    description: "Manage your entire website from one place.",
  },
  {
    icon: Database,
    title: "Dynamic Content",
    description: "Manage products, services and website content.",
  },
  {
    icon: Settings2,
    title: "Complete Control",
    description: "Configure and maintain your digital platform.",
  },
];

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-[1.05fr_1fr]">

      {/* Branding Panel */}
      <section className="relative hidden overflow-hidden bg-[#0b162c] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />

        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-500/20 blur-[120px]" />

        <div className="relative z-10">
          <div className="inline-flex rounded-xl bg-white p-3">
            <Image
              src="/images/logo/cti-logo.jpg"
              alt="CTI System & Solutions"
              width={140}
              height={65}
              className="h-12 w-auto object-contain"
            />
          </div>
        </div>

        <div className="relative z-10 max-w-lg py-12">

          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300">
            <ShieldCheck size={16} className="text-red-400" />
            Administration Portal
          </div>

          <h1 className="text-4xl font-bold leading-tight tracking-tight xl:text-6xl">
            Manage smarter.
            <span className="mt-2 block text-red-500">
              Operate better.
            </span>
          </h1>

          <p className="mt-5 max-w-md text-sm leading-relaxed text-slate-400 xl:text-base">
            Welcome to the CTI System &amp; Solutions
            administration platform.
          </p>

          <div className="mt-10 space-y-6">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="flex items-center gap-4"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                    <Icon size={22} className="text-red-400" />
                  </div>

                  <div>
                    <h2 className="text-sm font-semibold">
                      {feature.title}
                    </h2>

                    <p className="mt-1 text-xs text-slate-400">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          CTI System &amp; Solutions — Administration Portal
        </p>
      </section>

      {/* Login Panel */}
      <section className="relative flex min-h-dvh flex-col justify-center px-6 py-20 sm:px-12 lg:px-16">

        <Link
          href="/"
          className="absolute left-6 top-7 inline-flex items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-[#203164] sm:left-12 lg:left-16"
        >
          <ArrowLeft size={16} />
          Back to Website
        </Link>

        <div className="mx-auto w-full max-w-[420px]">

          <Image
            src="/images/logo/cti-logo.jpg"
            alt="CTI System & Solutions"
            width={150}
            height={70}
            className="mb-8 h-14 w-auto object-contain lg:hidden"
          />

          <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#203164]/10 text-[#203164]">
            <ShieldCheck size={28} />
          </div>

          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-red-600">
            Admin Portal
          </p>

          <h2 className="text-3xl font-bold tracking-tight text-[#0b162c] sm:text-4xl">
            Welcome back.
          </h2>

          <p className="mb-8 mt-3 text-sm leading-relaxed text-slate-500">
            Enter your credentials to access the CTI
            administration dashboard.
          </p>

          <LoginForm />

          <div className="mt-8 border-t border-slate-100 pt-5 text-center text-xs leading-relaxed text-slate-400">
            CTI System &amp; Solutions
            <br />
            Internal Management System
          </div>

        </div>
      </section>
    </main>
  );
}
