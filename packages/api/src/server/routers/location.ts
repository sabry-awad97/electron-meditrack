import { os } from "@orpc/server";
import { z } from "zod";
import { locationSchema, locationListSchema } from "@meditrack/schema";
import type { LocationDataService } from "@meditrack/db";
import type { PermissionService } from "../services/PermissionService";
import type { AuditService } from "../services/AuditService";
import type { AuthedProcedure } from "../procedures";
import { requirePermission } from "../middleware/requirePermission";

/**
 * Location router factory
 * Creates router with injected services and authenticated base procedure
 */
export function createLocationRouter(
  locationDataService: LocationDataService,
  authed: AuthedProcedure,
  permissionService: PermissionService,
  auditService: AuditService,
) {
  return os.router({
    /**
     * Get all active locations
     * Requires: location:read permission
     */
    getAll: authed
      .use(requirePermission("location:read", permissionService, auditService))
      .output(locationListSchema)
      .handler(async () => locationDataService.getAllLocations()),

    /**
     * Get location by ID
     * Requires: location:read permission
     */
    getById: authed
      .use(requirePermission("location:read", permissionService, auditService))
      .input(z.object({ id: z.string() }))
      .output(locationSchema.nullable())
      .handler(async ({ input }) =>
        locationDataService.getLocationById(input.id),
      ),

    /**
     * Get location by code
     * Requires: location:read permission
     */
    getByCode: authed
      .use(requirePermission("location:read", permissionService, auditService))
      .input(z.object({ code: z.string() }))
      .output(locationSchema.nullable())
      .handler(async ({ input }) =>
        locationDataService.getLocationByCode(input.code),
      ),

    /**
     * Get locations by type
     * Requires: location:read permission
     */
    getByType: authed
      .use(requirePermission("location:read", permissionService, auditService))
      .input(
        z.object({
          type: z.enum(["shelf", "fridge", "cabinet", "drawer", "counter"]),
        }),
      )
      .output(locationListSchema)
      .handler(async ({ input }) =>
        locationDataService.getLocationsByType(input.type),
      ),

    /**
     * Get locations by zone
     * Requires: location:read permission
     */
    getByZone: authed
      .use(requirePermission("location:read", permissionService, auditService))
      .input(z.object({ zone: z.string() }))
      .output(locationListSchema)
      .handler(async ({ input }) =>
        locationDataService.getLocationsByZone(input.zone),
      ),
  });
}
