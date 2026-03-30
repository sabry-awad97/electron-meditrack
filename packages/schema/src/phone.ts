import { z } from "zod";

/**
 * Phone Number Schema
 * Represents contact phone numbers for staff, customers, and other entities
 */

/**
 * Phone type enum
 */
export const phoneTypeEnum = z.enum(["MOBILE", "HOME", "WORK", "FAX", "OTHER"]);

export type PhoneTypeEnum = z.infer<typeof phoneTypeEnum>;

/**
 * Phone number schema
 */
export const phoneNumberSchema = z.object({
  id: z.string(),
  number: z.string(),
  type: phoneTypeEnum,
  isPrimary: z.boolean(),
  isActive: z.boolean(),
  notes: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  // Foreign keys for polymorphic relations
  staffMemberId: z.string().nullable(),
  customerId: z.string().nullable(),
});

export type PhoneNumber = z.infer<typeof phoneNumberSchema>;
