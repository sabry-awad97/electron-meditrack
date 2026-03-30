import { os } from "@orpc/server";
import { z } from "zod";
import {
  unitListSchema,
  unitSchema,
  createUnitSchema,
  updateUnitSchema,
} from "@meditrack/schema";
import type { UnitDataService } from "@meditrack/db";
import type { PermissionService } from "../services/PermissionService";
import type { AuditService } from "../services/AuditService";
import type { AuthedProcedure } from "../procedures";
import { requirePermission } from "../middleware/requirePermission";

/**
 * Unit router factory
 * Creates router with injected services and authenticated base procedure
 */
export function createUnitRouter(
  unitDataService: UnitDataService,
  authed: AuthedProcedure,
  permissionService: PermissionService,
  auditService: AuditService,
) {
  return os.router({
    /**
     * Get all units
     * Requires: unit:read permission
     */
    getAll: authed
      .use(requirePermission("unit:read", permissionService, auditService))
      .output(unitListSchema)
      .handler(async () => unitDataService.getAllUnits()),

    /**
     * Get a single unit by ID
     * Requires: unit:read permission
     */
    getById: authed
      .use(requirePermission("unit:read", permissionService, auditService))
      .input(z.string())
      .output(unitSchema.nullable())
      .handler(async ({ input }) => unitDataService.getUnitById(input)),

    /**
     * Get unit by name
     * Requires: unit:read permission
     */
    getByName: authed
      .use(requirePermission("unit:read", permissionService, auditService))
      .input(z.string())
      .output(unitSchema.nullable())
      .handler(async ({ input }) => unitDataService.getUnitByName(input)),

    /**
     * Get unit by abbreviation
     * Requires: unit:read permission
     */
    getByAbbreviation: authed
      .use(requirePermission("unit:read", permissionService, auditService))
      .input(z.string())
      .output(unitSchema.nullable())
      .handler(async ({ input }) =>
        unitDataService.getUnitByAbbreviation(input),
      ),

    /**
     * Create a new unit
     * Requires: unit:create permission
     */
    create: authed
      .use(requirePermission("unit:create", permissionService, auditService))
      .input(createUnitSchema)
      .output(unitSchema)
      .handler(async ({ input }) => unitDataService.createUnit(input)),

    /**
     * Update an existing unit
     * Requires: unit:update permission
     */
    update: authed
      .use(requirePermission("unit:update", permissionService, auditService))
      .input(
        z.object({
          id: z.string(),
          data: updateUnitSchema.omit({ id: true }),
        }),
      )
      .output(unitSchema.nullable())
      .handler(async ({ input }) =>
        unitDataService.updateUnit(input.id, input.data),
      ),

    /**
     * Delete a unit
     * Requires: unit:delete permission
     */
    delete: authed
      .use(requirePermission("unit:delete", permissionService, auditService))
      .input(z.string())
      .output(z.boolean())
      .handler(async ({ input }) => unitDataService.deleteUnit(input)),

    /**
     * Search units by name or abbreviation
     * Requires: unit:read permission
     */
    search: authed
      .use(requirePermission("unit:read", permissionService, auditService))
      .input(z.string())
      .output(unitListSchema)
      .handler(async ({ input }) => unitDataService.searchUnits(input)),
  });
}
