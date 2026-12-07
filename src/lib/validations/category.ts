import { z } from "zod";

export const categorySchema = z.object({
  id: z.string().min(1).max(191).optional(),

  type: z.enum(["product", "blog"]),

  name: z.string().trim().min(2, "Enter a valid category name.").max(150),

  description: z.string().trim().max(2000).default(""),

  status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),

  sortOrder: z.number().int().min(1).max(99999).default(1),

  confirmShift: z.boolean().default(false),
});

export const deleteCategorySchema = z.object({
  id: z.string().min(1).max(191),
  type: z.enum(["product", "blog"]),
  targetCategoryId: z.string().trim().min(1).optional(),
});

export type CategoryInput = z.infer<typeof categorySchema>;
