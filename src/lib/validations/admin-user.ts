import { z } from "zod";

export const adminRoleSchema = z.enum([
  "SUPER_ADMIN",
  "ADMIN",
  "EDITOR",
]);

export const adminPasswordSchema = z
  .string()
  .min(12, "Password must contain at least 12 characters.")
  .max(72)
  .refine(
    (value) =>
      new TextEncoder().encode(value).length <= 72,
    "Password is too long."
  )
  .regex(/[A-Z]/, "Include an uppercase letter.")
  .regex(/[a-z]/, "Include a lowercase letter.")
  .regex(/[0-9]/, "Include a number.")
  .regex(
    /[^A-Za-z0-9\s]/,
    "Include a special character."
  );

const adminFields = {
  name: z.string().trim().min(2).max(100),

  email: z
    .string()
    .trim()
    .email()
    .max(191)
    .transform((value) => value.toLowerCase()),

  role: adminRoleSchema,

  isActive: z.boolean(),
};

export const createAdminSchema = z.object({
  ...adminFields,
  password: adminPasswordSchema,
});

export const updateAdminSchema = z.object({
  ...adminFields,
  id: z.string().min(1).max(191),
});

export const resetAdminPasswordSchema = z.object({
  id: z.string().min(1).max(191),
  password: adminPasswordSchema,
});