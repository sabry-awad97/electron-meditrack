import { os } from "@orpc/server";
import { z } from "zod";
import {
  customerListSchema,
  customerSearchParamsSchema,
} from "@meditrack/schema";
import type { CustomerDataService } from "@meditrack/db";
import type { PermissionService } from "../services/PermissionService";
import type { AuditService } from "../services/AuditService";
import type { AuthedProcedure } from "../procedures";
import { requirePermission } from "../middleware/requirePermission";

/**
 * Customer router factory
 * Creates router with injected services and authenticated base procedure
 */
export function createCustomerRouter(
  customerDataService: CustomerDataService,
  authed: AuthedProcedure,
  permissionService: PermissionService,
  auditService: AuditService,
) {
  return os.router({
    /**
     * Get all customers with optional search filtering
     * Requires: customer:read permission
     */
    getAll: authed
      .use(requirePermission("customer:read", permissionService, auditService))
      .input(customerSearchParamsSchema.nullable())
      .output(customerListSchema)
      .handler(async ({ input }) => customerDataService.getCustomers(input)),

    /**
     * Get a single customer by ID
     * Requires: customer:read permission
     */
    getById: authed
      .use(requirePermission("customer:read", permissionService, auditService))
      .input(z.string())
      .output(customerListSchema.element.nullable())
      .handler(async ({ input }) => customerDataService.getCustomerById(input)),
  });
}
