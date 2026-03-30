import { z } from "zod";

/**
 * Product Category Schema
 * Represents a product category with icon and metadata
 */
export const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  icon: z.string(),
  description: z.string().nullable(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().default(0),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type Category = z.infer<typeof categorySchema>;

/**
 * Category list response schema
 */
export const categoryListSchema = z.array(categorySchema);

export type CategoryList = z.infer<typeof categoryListSchema>;
