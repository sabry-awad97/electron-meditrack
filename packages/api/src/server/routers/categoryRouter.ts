import { os } from "@orpc/server";
import { z } from "zod";
import { categoryListSchema, categorySchema } from "@meditrack/schema";
import type { CategoryDataService } from "@meditrack/db";
import type { PermissionService } from "../services/PermissionService";
import type { AuditService } from "../services/AuditService";
import type { AuthedProcedure } from "../procedures";
import { requirePermission } from "../middleware/requirePermission";

/**
 * Category router factory
 * Creates router with injected services and authenticated base procedure
 */
export function createCategoryRouter(
  categoryDataService: CategoryDataService,
  authed: AuthedProcedure,
  permissionService: PermissionService,
  auditService: AuditService,
) {
  return os.router({
    /**
     * Get all active categories
     * Requires: category:read permission
     */
    getAll: authed
      .use(requirePermission("category:read", permissionService, auditService))
      .output(categoryListSchema)
      .handler(async () => categoryDataService.getAllCategories()),

    /**
     * Get a single category by ID
     * Requires: category:read permission
     */
    getById: authed
      .use(requirePermission("category:read", permissionService, auditService))
      .input(z.string())
      .output(categorySchema.nullable())
      .handler(async ({ input }) => categoryDataService.getCategoryById(input)),

    /**
     * Get a category by name
     * Requires: category:read permission
     */
    getByName: authed
      .use(requirePermission("category:read", permissionService, auditService))
      .input(z.string())
      .output(categorySchema.nullable())
      .handler(async ({ input }) =>
        categoryDataService.getCategoryByName(input),
      ),

    /**
     * Create a new category
     * Requires: category:create permission
     */
    create: authed
      .use(
        requirePermission("category:create", permissionService, auditService),
      )
      .input(
        categorySchema.omit({
          id: true,
          createdAt: true,
          updatedAt: true,
        }),
      )
      .output(categorySchema)
      .handler(async ({ input }) => categoryDataService.createCategory(input)),

    /**
     * Update an existing category
     * Requires: category:update permission
     */
    update: authed
      .use(
        requirePermission("category:update", permissionService, auditService),
      )
      .input(
        z.object({
          id: z.string(),
          data: categorySchema
            .omit({
              id: true,
              createdAt: true,
            })
            .partial(),
        }),
      )
      .output(categorySchema.nullable())
      .handler(async ({ input }) =>
        categoryDataService.updateCategory(input.id, input.data),
      ),

    /**
     * Delete a category (soft delete)
     * Requires: category:delete permission
     */
    delete: authed
      .use(
        requirePermission("category:delete", permissionService, auditService),
      )
      .input(z.string())
      .output(z.boolean())
      .handler(async ({ input }) => categoryDataService.deleteCategory(input)),
  });
}
