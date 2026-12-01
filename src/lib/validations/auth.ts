import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(191)
    .transform((email) => email.toLowerCase()),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters.")
    .max(72)
    .refine(
      (value) => new TextEncoder().encode(value).length <= 72,
      "Password is too long."
    ),
});

export type LoginInput = z.infer<typeof loginSchema>;