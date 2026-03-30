import { z } from "zod";
import { phoneNumberSchema } from "./phone";

/**
 * Customer schema - matches Prisma model structure
 */
export const customerSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  dateOfBirth: z.coerce.date().nullable(),
  address: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  postalCode: z.string().nullable(),
  notes: z.string().nullable(),
  lastVisit: z.coerce.date().nullable(),
  totalPurchases: z.number(),
  loyaltyPoints: z.number(),
  isActive: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  // Nullable relations - populated when included in query
  phoneNumbers: z.array(phoneNumberSchema).nullable(),
});

export type Customer = z.infer<typeof customerSchema>;

/**
 * Customer list response schema
 */
export const customerListSchema = z.array(customerSchema);

export type CustomerList = z.infer<typeof customerListSchema>;

/**
 * Customer search params schema
 */
export const customerSearchParamsSchema = z.object({
  query: z.string().nullable(),
});

export type CustomerSearchParams = z.infer<typeof customerSearchParamsSchema>;
