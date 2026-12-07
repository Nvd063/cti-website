
import { z } from "zod";

const optionalText = z.string().trim().max(10000).default("");

const imagePath = z
  .string()
  .trim()
  .max(191)
  .refine(
    (value) =>
      value === "" ||
      /^\/(?:images|api\/media)\//.test(value),
    "Invalid image path."
  );

export const serviceSchema = z.object({
  id: z.string().min(1).max(191).optional(),

  name: z.string().trim().min(2).max(191),
  title: z.string().trim().min(2).max(191),

  description: z.string().trim().min(5).max(20000),

  image: imagePath.refine(
    (value) => value.length > 0,
    "Please upload a service image."
  ),

  category: z.string().trim().max(191).default(""),

  heroTitle: z.string().trim().max(191).default(""),
  heroImage: imagePath.default(""),
  heroDescription: optionalText,

  overviewTitle: z.string().trim().max(191).default(""),
  overview: optionalText,

  featured: z.boolean().default(false),

  status: z.enum(["DRAFT", "PUBLISHED"]),

  sortOrder: z.number().int().min(1).max(99999),

  confirmShift: z.boolean().default(false),

  seoTitle: z.string().trim().max(191).default(""),
  seoDescription: z.string().trim().max(500).default(""),
});

export const solutionSchema = z.object({
  id: z.string().min(1).max(191).optional(),

  serviceId: z.string().min(1).max(191),

  title: z.string().trim().min(2).max(191),

  image: imagePath.default(""),

  description: optionalText,

  whatsappMessage: optionalText,

  isVisible: z.boolean().default(true),

  sortOrder: z.number().int().min(1).max(99999),

  confirmShift: z.boolean().default(false),
});

export const deleteServiceSchema = z.object({
  id: z.string().min(1).max(191),
  targetServiceId: z.string().min(1).max(191).optional(),
});

export const deleteSolutionSchema = z.object({
  id: z.string().min(1).max(191),
  serviceId: z.string().min(1).max(191),
});

export type ServiceInput = z.infer<typeof serviceSchema>;
export type SolutionInput = z.infer<typeof solutionSchema>;
