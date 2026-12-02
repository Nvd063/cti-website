import { z } from "zod";

export const productSchema = z
  .object({
    id: z.string().max(191).optional(),

    name: z.string().trim().min(2).max(191),

    slug: z
      .string()
      .trim()
      .min(2)
      .max(191)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid product slug."),

    description: z.string().trim().min(1).max(50000),

    shortDescription: z.string().trim().max(5000),

    categoryId: z.string().min(1).max(191),

    brand: z.string().trim().max(191),

    model: z.string().trim().max(191),

    sku: z.string().trim().max(191),

    image: z
      .string()
      .trim()
      .min(1)
      .max(191)
      .refine(
        (value) =>
          !value.includes("..") &&
          (/^\/images\/[a-zA-Z0-9_./ ()-]+\.(webp|png|jpg|jpeg|avif)$/i.test(
            value,
          ) ||
            /^\/api\/media\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
              value,
            )),
        "Please upload a valid product image.",
      ),

    price: z
      .number()
      .min(0)
      .max(9999999999.99)
      .refine(
        (value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.001,
        "Use a maximum of two decimal places.",
      )
      .nullable(),

    showPrice: z.boolean(),

    featured: z.boolean(),

    status: z.enum(["DRAFT", "PUBLISHED"]),

    sortOrder: z.number().int().min(0).max(99999),

    whatsappMessage: z.string().trim().max(5000),

    seoTitle: z.string().trim().max(191),

    seoDescription: z.string().trim().max(5000),
  })
  .refine((data) => !data.showPrice || data.price !== null, {
    path: ["price"],
    message: "Enter a price before enabling price visibility.",
  });

export type ProductInput = z.infer<typeof productSchema>;
