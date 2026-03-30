import { os } from "@orpc/server";
import { z } from "zod";
import {
  auditLogFiltersSchema,
  complianceReportSchema,
} from "@meditrack/schema";
import type { AuditService } from "../services/AuditService";
import type { PermissionService } from "../services/PermissionService";
import type { AuthedProcedure } from "../procedures";
import { requirePermission } from "../middleware/requirePermission";

/**
 * Audit Router Factory
 *
 * Creates audit log endpoints with authentication and authorization
 */
export function createAuditRouter(
  auditService: AuditService,
  authed: AuthedProcedure,
  permissionService: PermissionService,
) {
  return os.router({
    // Query audit logs with filters
    query: authed
      .use(requirePermission("audit:read", permissionService, auditService))
      .input(auditLogFiltersSchema)
      .output(
        z.array(
          z.object({
            id: z.string(),
            timestamp: z.coerce.date(),
            userId: z.string().nullable(),
            username: z.string().nullable(),
            branchId: z.string().nullable(),
            action: z.string(),
            resource: z.string(),
            resourceId: z.string().nullable(),
            details: z.string().nullable(),
            ipAddress: z.string().nullable(),
            userAgent: z.string().nullable(),
            success: z.boolean(),
            errorMessage: z.string().nullable(),
          }),
        ),
      )
      .handler(async ({ input }) => {
        return auditService.query(input);
      }),

    // Export audit logs as JSON
    exportJSON: authed
      .use(requirePermission("audit:export", permissionService, auditService))
      .input(
        z.object({
          startDate: z.coerce.date(),
          endDate: z.coerce.date(),
        }),
      )
      .output(z.object({ data: z.string() }))
      .handler(async ({ input }) => {
        const data = await auditService.exportJSON(
          input.startDate,
          input.endDate,
        );
        return { data };
      }),

    // Export audit logs as CSV
    exportCSV: authed
      .use(requirePermission("audit:export", permissionService, auditService))
      .input(
        z.object({
          startDate: z.coerce.date(),
          endDate: z.coerce.date(),
        }),
      )
      .output(z.object({ data: z.string() }))
      .handler(async ({ input }) => {
        const data = await auditService.exportCSV(
          input.startDate,
          input.endDate,
        );
        return { data };
      }),

    // Generate compliance report
    complianceReport: authed
      .use(requirePermission("audit:read", permissionService, auditService))
      .input(
        z.object({
          startDate: z.coerce.date(),
          endDate: z.coerce.date(),
        }),
      )
      .output(complianceReportSchema)
      .handler(async ({ input }) => {
        return auditService.generateComplianceReport(
          input.startDate,
          input.endDate,
        );
      }),
  });
}
