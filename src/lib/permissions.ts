
import "server-only";

import { connection } from "next/server";
import { redirect } from "next/navigation";

import {
  getSessionAdmin,
  type AdminRole,
} from "@/lib/session";

export async function requireAdmin(
  allowedRoles?: AdminRole[]
) {
  await connection();

  const admin = await getSessionAdmin();

  if (!admin) {
    redirect("/admin/login");
  }

  if (
    allowedRoles &&
    !allowedRoles.includes(admin.role)
  ) {
    redirect("/admin");
  }

  return admin;
}
