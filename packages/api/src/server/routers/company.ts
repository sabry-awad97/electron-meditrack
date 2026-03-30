import { os } from "@orpc/server";
import { z } from "zod";
import { companySchema, companyListSchema } from "@meditrack/schema";
import type { CompanyDataService } from "@meditrack/db";
import type { PermissionService } from "../services/PermissionService";
import type { AuditService } from "../services/AuditService";
import type { AuthedProcedure } from "../procedures";
import { requirePermission } from "../middleware/requirePermission";

/**
 * Company router factory
 * Creates router with injected services and authenticated base procedure
 */
export function createCompanyRouter(
  companyDataService: CompanyDataService,
  authed: AuthedProcedure,
  permissionService: PermissionService,
  auditService: AuditService,
) {
  return os.router({
    /**
     * Get all active companies
     * Requires: company:read permission
     */
    getAll: authed
      .use(requirePermission("company:read", permissionService, auditService))
      .output(companyListSchema)
      .handler(async () => companyDataService.getAllCompanies()),

    /**
     * Get company by ID
     * Requires: company:read permission
     */
    getById: authed
      .use(requirePermission("company:read", permissionService, auditService))
      .input(z.object({ id: z.string() }))
      .output(companySchema.nullable())
      .handler(async ({ input }) =>
        companyDataService.getCompanyById(input.id),
      ),

    /**
     * Get company by code
     * Requires: company:read permission
     */
    getByCode: authed
      .use(requirePermission("company:read", permissionService, auditService))
      .input(z.object({ code: z.string() }))
      .output(companySchema.nullable())
      .handler(async ({ input }) =>
        companyDataService.getCompanyByCode(input.code),
      ),

    /**
     * Get company by name
     * Requires: company:read permission
     */
    getByName: authed
      .use(requirePermission("company:read", permissionService, auditService))
      .input(z.object({ name: z.string() }))
      .output(companySchema.nullable())
      .handler(async ({ input }) =>
        companyDataService.getCompanyByName(input.name),
      ),

    /**
     * Get companies by country
     * Requires: company:read permission
     */
    getByCountry: authed
      .use(requirePermission("company:read", permissionService, auditService))
      .input(z.object({ country: z.string() }))
      .output(companyListSchema)
      .handler(async ({ input }) =>
        companyDataService.getCompaniesByCountry(input.country),
      ),

    /**
     * Search companies by name or code
     * Requires: company:read permission
     */
    search: authed
      .use(requirePermission("company:read", permissionService, auditService))
      .input(z.object({ query: z.string() }))
      .output(companyListSchema)
      .handler(async ({ input }) =>
        companyDataService.searchCompanies(input.query),
      ),

    /**
     * Create a new company
     * Requires: company:create permission
     */
    create: authed
      .use(requirePermission("company:create", permissionService, auditService))
      .input(
        companySchema.omit({
          id: true,
          createdAt: true,
          updatedAt: true,
        }),
      )
      .output(companySchema)
      .handler(async ({ input }) => companyDataService.createCompany(input)),

    /**
     * Update an existing company
     * Requires: company:update permission
     */
    update: authed
      .use(requirePermission("company:update", permissionService, auditService))
      .input(
        z.object({
          id: z.string(),
          data: companySchema
            .omit({
              id: true,
              createdAt: true,
            })
            .partial(),
        }),
      )
      .output(companySchema.nullable())
      .handler(async ({ input }) =>
        companyDataService.updateCompany(input.id, input.data),
      ),

    /**
     * Delete a company (soft delete)
     * Requires: company:delete permission
     */
    delete: authed
      .use(requirePermission("company:delete", permissionService, auditService))
      .input(z.string())
      .output(z.boolean())
      .handler(async ({ input }) => companyDataService.deleteCompany(input)),
  });
}
