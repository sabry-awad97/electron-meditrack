import { z } from "zod";

/**
 * Product Batch/Lot Schema
 * Represents a specific batch of a product with its own expiry date and purchase price
 */
export const productBatchSchema = z.object({
  id: z.string(),
  productId: z.string(),
  batchNumber: z.string(),
  expiryDate: z.date(), // Date object (matches Prisma)
  purchasePrice: z.number(),
  supplier: z.string().nullable(), // Matches Prisma nullable
  branchId: z.string().nullable(), // Optional branch reference (matches Prisma)
  quantity: z.number(), // Available quantity in this batch
  receivedDate: z.date(), // Date object (matches Prisma)
  isActive: z.boolean(), // Whether batch is active (matches Prisma)
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type ProductBatch = z.infer<typeof productBatchSchema>;

/**
 * Product Batch list response schema
 */
export const productBatchListSchema = z.array(productBatchSchema);

export type ProductBatchList = z.infer<typeof productBatchListSchema>;
