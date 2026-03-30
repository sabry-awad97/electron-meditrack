import { os } from "@orpc/server";
import { z } from "zod";
import { productBatchListSchema, productBatchSchema } from "@meditrack/schema";
import type { BatchDataService } from "@meditrack/db";

/**
 * Batch router factory
 * Creates router with injected BatchDataService
 */
export function createBatchRouter(batchDataService: BatchDataService) {
  return os.router({
    /**
     * Get all batches for a specific product (including expired)
     */
    getByProductId: os
      .input(z.string())
      .output(productBatchListSchema)
      .handler(async ({ input }) =>
        batchDataService.getBatchesByProductId(input),
      ),

    /**
     * Get active batches for a specific product (excluding expired)
     */
    getActiveByProductId: os
      .input(z.string())
      .output(productBatchListSchema)
      .handler(async ({ input }) =>
        batchDataService.getActiveBatchesByProductId(input),
      ),

    /**
     * Get a single batch by ID
     */
    getById: os
      .input(z.string())
      .output(productBatchSchema.nullable())
      .handler(async ({ input }) => batchDataService.getBatchById(input)),

    /**
     * Get all batches
     */
    getAll: os
      .output(productBatchListSchema)
      .handler(async () => batchDataService.getAllBatches()),

    /**
     * Get batches expiring soon
     */
    getExpiring: os
      .input(z.number().nullable())
      .output(productBatchListSchema)
      .handler(async ({ input }) => batchDataService.getExpiringBatches(input)),

    /**
     * Get expired batches
     */
    getExpired: os
      .output(productBatchListSchema)
      .handler(async () => batchDataService.getExpiredBatches()),
  });
}
