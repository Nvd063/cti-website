
import type { ReactNode } from "react";
import { Suspense } from "react";

import { requireAdmin } from "@/lib/permissions";
import AdminShell from "@/components/admin/AdminShell";
import SessionMonitor from "@/components/admin/auth/SessionMonitor";

export const instant = false;

async function ProtectedContent({
  children,
}: {
  children: ReactNode;
}) {
  const admin = await requireAdmin();

  return (
    <>
      <SessionMonitor />

      <AdminShell
        admin={{
          name: admin.name,
          email: admin.email,
          role: admin.role,
        }}
      >
        {children}
      </AdminShell>
    </>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#f4f6fa] text-sm text-slate-500">
          Loading dashboard...
        </div>
      }
    >
      <ProtectedContent>
        {children}
      </ProtectedContent>
    </Suspense>
  );
}
