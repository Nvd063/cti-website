
import type { ReactNode } from "react";
import { Suspense } from "react";

import { requireAdmin } from "@/lib/permissions";
import SessionMonitor from "@/components/admin/auth/SessionMonitor";

export const instant = false;

async function ProtectedContent({
  children,
}: {
  children: ReactNode;
}) {
  await requireAdmin();

  return (
    <>
      <SessionMonitor />
      {children}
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
        <div className="flex min-h-dvh items-center justify-center text-sm text-slate-500">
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
