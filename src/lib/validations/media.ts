import { z } from "zod";

export const updateMediaSchema = z.object({
  id: z.string().min(1).max(191),
  alt: z.string().trim().max(191),
});

export const deleteMediaSchema = z.object({
  id: z.string().min(1).max(191),
});