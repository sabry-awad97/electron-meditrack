import { z } from "zod";

/**
 * Branch Schema
 * Represents a pharmacy branch/location
 */
export const branchSchema = z.object({
  id: z.string(),
  code: z.string(), // Unique branch code (e.g., "MAIN", "DT001")
  name: z.string(), // Branch name (e.g., "Main Store")
  address: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  country: z.string().nullable(),
  postalCode: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  taxRate: z.number(), // Tax rate for this branch
  isActive: z.boolean(),
  isHeadquarters: z.boolean(), // Whether this is the main headquarters
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type Branch = z.infer<typeof branchSchema>;

/**
 * Branch list response schema
 */
export const branchListSchema = z.array(branchSchema);

export type BranchList = z.infer<typeof branchListSchema>;

/**
 * Branch select option schema (for dropdowns)
 */
export const branchSelectOptionSchema = z.object({
  value: z.string(), // branch code
  label: z.string(), // display name
  id: z.string(), // branch UUID
});

export type BranchSelectOption = z.infer<typeof branchSelectOptionSchema>;

export const branchSelectOptionsSchema = z.array(branchSelectOptionSchema);
