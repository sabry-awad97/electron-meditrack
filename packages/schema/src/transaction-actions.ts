import { z } from "zod";

/**
 * Transaction Ownership Transfer Schemas
 * Schemas for transferring transaction ownership between users
 */

// ============================================================================
// Transfer Transaction Ownership Schemas
// ============================================================================

/**
 * Transfer transaction ownership input schema
 * Used for transferring ownership of held transactions from one user to another
 */
export const transferTransactionOwnershipInputSchema = z.object({
  transactionIds: z
    .array(z.string().uuid("Invalid transaction ID"))
    .min(1, "At least one transaction ID is required"),
  fromUserId: z.string().uuid("Invalid from user ID"),
  toUserId: z.string().uuid("Invalid to user ID"),
  reason: z.string().nullable(),
});

export type TransferTransactionOwnershipInput = z.infer<
  typeof transferTransactionOwnershipInputSchema
>;

/**
 * Transfer transaction ownership output schema
 * Returns the number of transactions transferred and success status
 */
export const transferTransactionOwnershipOutputSchema = z.object({
  count: z.number().int().nonnegative(),
  success: z.boolean(),
});

export type TransferTransactionOwnershipOutput = z.infer<
  typeof transferTransactionOwnershipOutputSchema
>;
