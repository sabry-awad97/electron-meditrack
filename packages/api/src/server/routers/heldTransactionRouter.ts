import { os } from "@orpc/server";
import { z } from "zod";
import {
  heldTransactionListSchema,
  heldTransactionSchema,
  holdTransactionInputSchema,
  resumeTransactionResponseSchema,
} from "@meditrack/schema";
import type { HeldTransactionDataService } from "@meditrack/db";

/**
 * Held Transaction router factory
 * Creates router with injected HeldTransactionDataService
 */
export function createHeldTransactionRouter(
  heldTransactionDataService: HeldTransactionDataService,
) {
  return os.router({
    /**
     * Get all held transactions (excluding resumed/expired)
     */
    getAll: os
      .output(heldTransactionListSchema)
      .handler(async () => heldTransactionDataService.getHeldTransactions()),

    /**
     * Get a held transaction by ID
     */
    getById: os
      .input(z.string())
      .output(heldTransactionSchema.nullable())
      .handler(async ({ input }) =>
        heldTransactionDataService.getHeldTransactionById(input),
      ),

    /**
     * Hold a transaction
     */
    hold: os
      .input(holdTransactionInputSchema)
      .output(heldTransactionSchema)
      .handler(async ({ input }) => {
        // Map cartItems to orderLineItems for the data service
        const { cartItems, ...rest } = input;
        return heldTransactionDataService.holdTransaction({
          ...rest,
          orderLineItems: cartItems,
        });
      }),

    /**
     * Resume a held transaction
     */
    resume: os
      .input(
        z.object({
          id: z.string(),
          resumedBy: z.string(),
        }),
      )
      .output(resumeTransactionResponseSchema)
      .handler(async ({ input }) =>
        heldTransactionDataService.resumeTransaction(input.id, input.resumedBy),
      ),

    /**
     * Delete a held transaction
     */
    delete: os
      .input(z.string())
      .output(z.boolean())
      .handler(async ({ input }) =>
        heldTransactionDataService.deleteHeldTransaction(input),
      ),

    /**
     * Cleanup expired transactions (admin endpoint)
     */
    cleanupExpired: os
      .output(z.number())
      .handler(async () =>
        heldTransactionDataService.cleanupExpiredTransactions(),
      ),

    /**
     * Get held transactions by branch
     */
    getByBranch: os
      .input(z.string())
      .output(heldTransactionListSchema)
      .handler(async ({ input }) =>
        heldTransactionDataService.getHeldTransactionsByBranch(input),
      ),

    /**
     * Get held transaction statistics
     */
    getStatistics: os
      .output(
        z.object({
          totalHeld: z.number(),
          totalResumed: z.number(),
          totalExpired: z.number(),
          expiringSoon: z.number(),
          averageHoldTime: z.number(),
        }),
      )
      .handler(async () =>
        heldTransactionDataService.getHeldTransactionStatistics(),
      ),
  });
}
