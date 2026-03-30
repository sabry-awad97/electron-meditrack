import { z } from "zod";

/**
 * Unit definition - user-defined units
 */
export const unitSchema = z.object({
  id: z.string(),
  name: z.string(), // e.g., "Tablet", "Strip", "Box"
  abbreviation: z.string(), // e.g., "tab", "strip", "box"
  description: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type Unit = z.infer<typeof unitSchema>;

/**
 * Unit list response schema
 */
export const unitListSchema = z.array(unitSchema);

export type UnitList = z.infer<typeof unitListSchema>;

/**
 * Unit conversion definition
 * Defines how many base units are in a larger unit
 * Example: 1 strip = 10 tablets
 */
export const unitConversionSchema = z.object({
  fromUnitId: z.string(), // The larger unit (e.g., "strip")
  toUnitId: z.string(), // The base unit (e.g., "tablet")
  factor: z.number().positive(), // How many base units in one larger unit (e.g., 10)
  isDefault: z.boolean().default(false), // Whether this unit is selected by default in POS
  isEnabled: z.boolean().default(true), // Whether this unit can be sold/purchased
});

export type UnitConversion = z.infer<typeof unitConversionSchema>;

/**
 * Product unit configuration
 * Defines which unit is the base unit and how to convert to other units
 */
export const productUnitConfigSchema = z.object({
  baseUnitId: z.string(), // The smallest unit for this product
  conversions: z.array(unitConversionSchema), // How to convert to larger units
});

export type ProductUnitConfig = z.infer<typeof productUnitConfigSchema>;

/**
 * Create unit input schema
 */
export const createUnitSchema = z.object({
  name: z.string().min(1),
  abbreviation: z.string().min(1),
  description: z.string().nullable(),
});

export type CreateUnitInput = z.infer<typeof createUnitSchema>;

/**
 * Update unit input schema
 */
export const updateUnitSchema = z.object({
  id: z.string(),
  name: z.string().min(1).nullable(),
  abbreviation: z.string().min(1).nullable(),
  description: z.string().nullable(),
});

export type UpdateUnitInput = z.infer<typeof updateUnitSchema>;
