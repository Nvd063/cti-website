import { Suspense } from "react";

import AdminUsersManager from "@/components/admin/admin-users/AdminUsersManager";

import { getAdminUsers } from "@/services/admin/admin-users.service";

async function AdminUsersContent() {
  const data = await getAdminUsers();

  return (
    <AdminUsersManager
      users={data.users}
      currentAdminId={data.currentAdminId}
    />
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse space-y-5">
          <div className="h-12 w-56 rounded-xl bg-slate-200" />

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map(
              (_, index) => (
                <div
                  key={index}
                  className="h-32 rounded-2xl bg-white"
                />
              )
            )}
          </div>

          <div className="h-20 rounded-2xl bg-white" />

          <div className="h-72 rounded-2xl bg-white" />
        </div>
      }
    >
      <AdminUsersContent />
    </Suspense>
  );
}