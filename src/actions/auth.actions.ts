"use server";

import { redirect } from "next/navigation";

import { loginSchema } from "@/lib/validations/auth";
import { verifyAdminCredentials } from "@/lib/security/admin-login";
import {
  createSession,
  destroySession,
  refreshSessionActivity,
} from "@/lib/session";

export type LoginState = {
  error: string | null;
};

export async function loginAction(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const result = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!result.success) {
    return {
      error: "Please enter a valid email and password.",
    };
  }

  try {
    const adminId = await verifyAdminCredentials(
      result.data.email,
      result.data.password,
    );

    if (!adminId) {
      return {
        error: "Invalid credentials or too many login attempts.",
      };
    }

    await createSession(adminId);
  } catch (error) {
    console.error("Admin authentication failed:", error);

    return {
      error: "Unable to sign in. Please try again.",
    };
  }

  redirect("/admin");
}

export async function logoutAction() {
  await destroySession();

  redirect("/admin/login");
}
export async function sessionActivityAction() {
  return refreshSessionActivity();
}