
import { z } from "zod";

const imagePath = z
  .string()
  .trim()
  .max(191)
  .refine(
    (value) =>
      !value ||
      /^\/(?:images|api\/media)\//.test(value),
    "Invalid image path."
  );

export const blogContentBlockSchema = z.object({
  id: z.string().min(1).max(191),

  type: z.enum([
    "heading",
    "paragraph",
    "list",
    "quote",
    "image",
  ]),

  text: z.string().max(20000).optional(),

  items: z.array(
    z.string().max(2000)
  ).max(100).optional(),

  image: imagePath.optional(),

  imageAlt: z.string().max(191).optional(),
}).superRefine((block, ctx) => {
  const valid =
    block.type === "image"
      ? Boolean(block.image)
      : block.type === "list"
        ? Boolean(
            block.items?.length &&
            block.items.every((item) => item.trim())
          )
        : Boolean(block.text?.trim());

  if (!valid) {
    ctx.addIssue({
      code: "custom",
      message: "Complete all blog content blocks.",
    });
  }
});

export const blogSchema = z.object({
  id: z.string().min(1).max(191).optional(),

  title: z.string().trim().min(3).max(191),

  excerpt: z.string().trim().min(10).max(2000),

  categoryId: z.string().min(1).max(191),

  image: imagePath.refine(
    (value) => Boolean(value),
    "Please upload a featured image."
  ),

  imageAlt: z.string().trim().max(191).default(""),

  content: z.array(
    blogContentBlockSchema
  ).max(150),

  authorName: z.string().trim().min(2).max(191),

  authorDesignation: z.string().trim().max(191).default(""),

  authorImage: imagePath.default(""),

  tags: z.array(
    z.string().trim().min(1).max(100)
  ).max(30).default([]),

  featured: z.boolean().default(false),

  status: z.enum(["DRAFT", "PUBLISHED"]),

  sortOrder: z.number().int().min(1).max(99999),

  confirmShift: z.boolean().default(false),

  seoTitle: z.string().trim().max(191).default(""),

  seoDescription: z.string().trim().max(500).default(""),
}).superRefine((data, ctx) => {
  if (
    data.status === "PUBLISHED" &&
    data.content.length === 0
  ) {
    ctx.addIssue({
      code: "custom",
      message: "Add blog content before publishing.",
      path: ["content"],
    });
  }
});

export const deleteBlogSchema = z.object({
  id: z.string().min(1).max(191),
});

export type BlogInput = z.infer<typeof blogSchema>;

export type BlogContentInput = z.infer<
  typeof blogContentBlockSchema
>;
