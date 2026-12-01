import { requireAdmin } from "@/lib/permissions";
import { logoutAction } from "@/actions/auth.actions";
import { ShieldCheck, LogOut } from "lucide-react";
export const instant = false;

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();

  return (
    <main className="flex min-h-dvh items-center justify-center p-5">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">

        <ShieldCheck
          size={48}
          className="mb-5 text-green-600"
        />

        <h1 className="text-2xl font-bold text-[#203164]">
          Welcome, {admin.name}
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          You have successfully signed in.
        </p>

        <div className="my-6 space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
          <p>Email: {admin.email}</p>
          <p>Role: {admin.role}</p>
          <p>Account Status: Active</p>
        </div>

        <form action={logoutAction}>
          <button
            type="submit"
            className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </form>

      </div>
    </main>
  );
}