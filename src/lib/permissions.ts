
import "server-only";

import { connection } from "next/server";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

import type { AdminRole } from "@/generated/prisma/enums";

export async function requireAdmin(
  allowedRoles?: AdminRole[]
) {
  // Authentication must run at request time.
  await connection();

  const session = await auth();

  if (!session?.user?.id) {
    redirect("/admin/login");
  }

  const admin = await prisma.adminUser.findUnique({
    where: {
      id: session.user.id,
    },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      isActive: true,
    },
  });

  if (!admin || !admin.isActive) {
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
