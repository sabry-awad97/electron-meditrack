import { z } from "zod";

/**
 * Location Schema
 * Represents a physical storage location in the pharmacy
 */
export const locationSchema = z.object({
  id: z.string(),
  branchId: z.string(), // Branch reference from Prisma model
  code: z.string(), // Location code (e.g., "A1", "B2", "Fridge-1")
  name: z.string(), // Descriptive name (e.g., "Shelf A - Row 1", "Refrigerator 1")
  type: z.enum(["SHELF", "FRIDGE", "CABINET", "DRAWER", "COUNTER"]), // Match Prisma enum
  zone: z.string().nullable(), // Zone/area in pharmacy (e.g., "Front", "Back", "Storage")
  description: z.string().nullable(), // Additional notes
  isActive: z.boolean(), // Whether location is currently in use
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type Location = z.infer<typeof locationSchema>;

/**
 * Location list response schema
 */
export const locationListSchema = z.array(locationSchema);

export type LocationList = z.infer<typeof locationListSchema>;
