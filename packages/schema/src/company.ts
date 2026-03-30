import { z } from "zod";

/**
 * Company Schema
 * Represents a pharmaceutical manufacturer/company
 */
export const companySchema = z.object({
  id: z.string(),
  name: z.string(), // Company name (e.g., "Pfizer", "Teva")
  code: z.string().nullable(), // Short code/abbreviation (e.g., "PFZ", "TEVA")
  country: z.string().nullable(), // Country of origin
  website: z.string().nullable(), // Company website
  email: z.string().nullable(), // Contact email
  phone: z.string().nullable(), // Contact phone
  description: z.string().nullable(), // Additional notes
  isActive: z.boolean(), // Whether company is currently active
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type Company = z.infer<typeof companySchema>;

/**
 * Company list response schema
 */
export const companyListSchema = z.array(companySchema);

export type CompanyList = z.infer<typeof companyListSchema>;
