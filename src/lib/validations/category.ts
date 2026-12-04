
import { z } from "zod";

export const categorySchema = z.object({
  id: z.string().min(1).max(191).optional(),

  type: z.enum(["product", "blog"]),

  name: z
    .string()
    .trim()
    .min(2, "Enter a valid category name.")
    .max(150),

  description: z
    .string()
    .trim()
    .max(2000)
    .default(""),

  status: z
    .enum(["DRAFT", "PUBLISHED"])
    .default("PUBLISHED"),

  sortOrder: z
    .number()
    .int()
    .min(0)
    .max(99999)
    .default(0),
});

export const deleteCategorySchema = z.object({
  id: z.string().min(1).max(191),
  type: z.enum(["product", "blog"]),
});

export type CategoryInput = z.infer<
  typeof categorySchema
>;
