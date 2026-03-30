import { z } from "zod";
import { productBatchSchema } from "./batch";
import { categorySchema } from "./category";

/**
 * Unit conversion schema for product relationships
 */
const unitConversionForProductSchema = z.object({
  id: z.string(),
  fromUnitId: z.string(),
  toUnitId: z.string(),
  factor: z.number(),
  isDefault: z.boolean(),
  isEnabled: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

/**
 * Unit schema for product relationships
 */
const unitForProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  abbreviation: z.string(),
  description: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

/**
 * Branch inventory schema
 */
export const branchInventorySchema = z.object({
  id: z.string(),
  branchId: z.string(),
  productId: z.string(),
  stock: z.number(),
  minStock: z.number(),
  maxStock: z.number().nullable(),
  isActive: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

/**
 * Product unit configuration schema with relationships
 */
export const productUnitConfigWithRelationsSchema = z
  .object({
    id: z.string(),
    productId: z.string(),
    baseUnitId: z.string(),
    createdAt: z.date(),
    updatedAt: z.date(),
    baseUnit: unitForProductSchema.extend({
      conversionsFrom: z.array(unitConversionForProductSchema),
      conversionsTo: z.array(unitConversionForProductSchema),
    }),
  })
  .transform((data) => ({
    ...data,
    // Flatten conversions for frontend compatibility
    conversions: [
      ...data.baseUnit.conversionsFrom,
      ...data.baseUnit.conversionsTo,
    ],
  }));

/**
 * Product with full relationships schema
 */
export const productWithRelationsSchema = z.object({
  id: z.string(),
  name: z.string(),
  sku: z.string(), // Internal store SKU code
  barcode: z.string(), // International barcode (EAN, UPC, etc.)
  categoryId: z.string(), // Reference to category table (matches Prisma)
  companyId: z.string().nullable(), // Reference to company/manufacturer table
  locationId: z.string().nullable(), // Reference to location table
  price: z.number(), // Price per base unit
  notes: z.string().nullable(), // Additional notes about the product
  isActive: z.boolean(), // Whether product is active (matches Prisma)
  createdAt: z.date(),
  updatedAt: z.date(),
  category: categorySchema,
  unitConfig: productUnitConfigWithRelationsSchema.nullable(),
  branchInventory: z.array(branchInventorySchema),
});

export type ProductWithRelations = z.infer<typeof productWithRelationsSchema>;

/**
 * Utility function to calculate total stock from branch inventory
 */
export const calculateProductStock = (
  branchInventory: Array<{ stock: number; isActive: boolean }>,
): number => {
  return branchInventory.reduce(
    (total, inventory) =>
      inventory.isActive ? total + inventory.stock : total,
    0,
  );
};

/**
 * Product list response schema
 */
export const productListSchema = z.array(productWithRelationsSchema);

export type ProductList = z.infer<typeof productListSchema>;

/**
 * Product search params schema
 */
export const productSearchParamsSchema = z.object({
  query: z.string().nullable(),
  category: z.string().nullable(),
});

export type ProductSearchParams = z.infer<typeof productSearchParamsSchema>;

/**
 * Product with best batch schema (for POS scanning)
 */
export const productWithBestBatchSchema = z.object({
  product: productWithRelationsSchema,
  batch: productBatchSchema.nullable(),
});

export type ProductWithBestBatch = z.infer<typeof productWithBestBatchSchema>;
