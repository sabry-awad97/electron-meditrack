import { os } from "@orpc/server";
import type { RoleDataService } from "@meditrack/db";
import { roleSchema } from "@meditrack/schema";
import { z } from "zod";

/**
 * Role Router
 *
 * Provides endpoints for role management
 */
export function createRoleRouter(roleService: RoleDataService) {
  return os.router({
    /**
     * Get all roles
     * Returns all roles ordered by level (Admin, Manager, Pharmacist, Cashier)
     */
    getAll: os.output(z.array(roleSchema)).handler(async () => {
      return roleService.getAllRoles();
    }),

    /**
     * Get role by ID
     */
    getById: os
      .input(z.object({ id: z.string() }))
      .output(roleSchema.nullable())
      .handler(async ({ input }) => {
        return roleService.getRoleById(input.id);
      }),

    /**
     * Get role by name
     */
    getByName: os
      .input(z.object({ name: z.string() }))
      .output(roleSchema.nullable())
      .handler(async ({ input }) => {
        return roleService.getRoleByName(input.name);
      }),
  });
}
