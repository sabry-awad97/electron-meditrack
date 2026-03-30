import { os } from "@orpc/server";
import { z } from "zod";
import {
  productListSchema,
  productWithRelationsSchema,
  productSearchParamsSchema,
  productWithBestBatchSchema,
} from "@meditrack/schema";
import type { ProductDataService, BatchDataService } from "@meditrack/db";
import type { PermissionService } from "../services/PermissionService";
import type { AuditService } from "../services/AuditService";
import type { AuthedProcedure } from "../procedures";
import { requirePermission } from "../middleware/requirePermission";

/**
 * Product router factory
 * Creates router with injected services and authenticated base procedure
 */
export function createProductRouter(
  productDataService: ProductDataService,
  batchDataService: BatchDataService,
  authed: AuthedProcedure,
  permissionService: PermissionService,
  auditService: AuditService,
) {
  return os.router({
    /**
     * Get all products with optional search and category filtering
     * Requires: product:read permission
     */
    getAll: authed
      .use(requirePermission("product:read", permissionService, auditService))
      .input(productSearchParamsSchema.nullable())
      .output(productListSchema)
      .handler(async ({ input }) => productDataService.getProducts(input)),

    /**
     * Get a single product by ID
     * Requires: product:read permission
     */
    getById: authed
      .use(requirePermission("product:read", permissionService, auditService))
      .input(z.string())
      .output(productWithRelationsSchema.nullable())
      .handler(async ({ input }) => productDataService.getProductById(input)),

    /**
     * Get all product categories
     * Requires: product:read permission
     */
    getCategories: authed
      .use(requirePermission("product:read", permissionService, auditService))
      .output(z.array(z.string()))
      .handler(async () => productDataService.getCategories()),

    /**
     * Get product by SKU/barcode with best batch (FEFO)
     * Used for POS scanning - automatically selects batch with earliest expiry
     * Requires: product:read permission
     */
    getWithBestBatch: authed
      .use(requirePermission("product:read", permissionService, auditService))
      .input(z.string())
      .output(productWithBestBatchSchema.nullable())
      .handler(async ({ input }) =>
        productDataService.getProductWithBestBatch(input, batchDataService),
      ),
  });
}
