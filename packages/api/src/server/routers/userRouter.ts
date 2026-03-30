import { os } from "@orpc/server";
import { z } from "zod";
import {
  createUserInputSchema,
  updateUserInputSchema,
  getUsersFiltersSchema,
  resetPasswordInputSchema,
  userSchema,
  viewActivityLogInputSchema,
  viewActivityLogOutputSchema,
  viewActiveSessionsInputSchema,
  viewActiveSessionsOutputSchema,
  revokeAllSessionsInputSchema,
  revokeAllSessionsOutputSchema,
  archiveUserInputSchema,
  archiveUserOutputSchema,
  restoreUserInputSchema,
  restoreUserOutputSchema,
  resetFailedAttemptsInputSchema,
  resetFailedAttemptsOutputSchema,
  viewLoginHistoryInputSchema,
  viewLoginHistoryOutputSchema,
  viewEffectivePermissionsInputSchema,
  viewEffectivePermissionsOutputSchema,
  transferTransactionOwnershipInputSchema,
  transferTransactionOwnershipOutputSchema,
  exportAuditTrailInputSchema,
  exportAuditTrailOutputSchema,
  viewHeldTransactionsInputSchema,
  viewHeldTransactionsOutputSchema,
  forcePasswordChangeInputSchema,
  forcePasswordChangeOutputSchema,
  lockUserInputSchema,
  lockUserOutputSchema,
  changeUserRoleInputSchema,
  changeUserRoleOutputSchema,
  assignUserToBranchInputSchema,
  assignUserToBranchOutputSchema,
} from "@meditrack/schema";
import type { UserService } from "../services/UserService";
import type { PermissionService } from "../services/PermissionService";
import type { AuditService } from "../services/AuditService";
import type { SaleService } from "../services/SaleService";
import type { SessionDataService } from "@meditrack/db/services/SessionDataService";
import type { HeldTransactionDataService } from "@meditrack/db/services/HeldTransactionDataService";
import type { AuthedProcedure } from "../procedures";
import { requirePermission } from "../middleware/requirePermission";
import type { AuthenticatedContext } from "../middleware/requirePermission";

/**
 * User Router Factory
 *
 * Creates user management endpoints with authentication and authorization
 */
export function createUserRouter(
  userService: UserService,
  authed: AuthedProcedure,
  permissionService: PermissionService,
  auditService: AuditService,
  sessionDataService: SessionDataService,
  saleService: SaleService,
  heldTransactionDataService: HeldTransactionDataService,
) {
  return os.router({
    // Create user
    create: authed
      .use(requirePermission("user:create", permissionService, auditService))
      .input(createUserInputSchema)
      .output(userSchema)
      .handler(async ({ input, context }) => {
        const ctx = context as AuthenticatedContext;
        return userService.createUser(input, {
          userId: ctx.user.id,
          username: ctx.user.username,
          ipAddress: ctx.ipAddress || null,
        });
      }),

    // Get all users with filters
    getAll: authed
      .use(requirePermission("user:read", permissionService, auditService))
      .input(getUsersFiltersSchema)
      .output(z.array(userSchema))
      .handler(async ({ input }) => {
        return userService.getUsers(input);
      }),

    // Get user by ID
    getById: authed
      .use(requirePermission("user:read", permissionService, auditService))
      .input(z.object({ id: z.string().uuid() }))
      .output(userSchema)
      .handler(async ({ input }) => {
        return userService.getUserById(input.id);
      }),

    // Update user
    update: authed
      .use(requirePermission("user:update", permissionService, auditService))
      .input(updateUserInputSchema)
      .output(userSchema)
      .handler(async ({ input, context }) => {
        const ctx = context as AuthenticatedContext;
        return userService.updateUser(input.id, input.data, {
          userId: ctx.user.id,
          username: ctx.user.username,
          ipAddress: ctx.ipAddress || null,
        });
      }),

    // Reset password (admin function)
    resetPassword: authed
      .use(
        requirePermission(
          "user:reset_password",
          permissionService,
          auditService,
        ),
      )
      .input(resetPasswordInputSchema)
      .output(z.object({ success: z.boolean() }))
      .handler(async ({ input, context }) => {
        const ctx = context as AuthenticatedContext;
        await userService.resetPassword(input.userId, input.newPassword, {
          userId: ctx.user.id,
          username: ctx.user.username,
          ipAddress: ctx.ipAddress || null,
        });
        return { success: true };
      }),

    // View activity log
    viewActivityLog: authed
      .use(
        requirePermission(
          "user:view_activity",
          permissionService,
          auditService,
        ),
      )
      .input(viewActivityLogInputSchema)
      .output(viewActivityLogOutputSchema)
      .handler(async ({ input }) => {
        const logs = await auditService.getAuditLogs({
          userId: input.userId,
          startDate: input.filters.startDate ?? null,
          endDate: input.filters.endDate ?? null,
          action: input.filters.action ?? null,
          success: input.filters.success ?? null,
          limit: input.filters.limit ?? 50,
          offset: input.filters.offset ?? 0,
          branchId: null,
          resource: null,
        });

        const total = logs.length; // Note: This is a simplified count
        const limit = input.filters.limit ?? 50;
        const hasMore = logs.length === limit;

        return {
          logs,
          total,
          hasMore,
        };
      }),

    // View active sessions
    viewActiveSessions: authed
      .use(
        requirePermission(
          "user:view_sessions",
          permissionService,
          auditService,
        ),
      )
      .input(viewActiveSessionsInputSchema)
      .output(viewActiveSessionsOutputSchema)
      .handler(async ({ input }) => {
        const sessions = await sessionDataService.getActiveSessionsByUserId(
          input.userId,
        );

        return {
          sessions,
        };
      }),

    // Revoke all sessions
    revokeAllSessions: authed
      .use(
        requirePermission(
          "user:revoke_sessions",
          permissionService,
          auditService,
        ),
      )
      .input(revokeAllSessionsInputSchema)
      .output(revokeAllSessionsOutputSchema)
      .handler(async ({ input, context }) => {
        return userService.revokeAllSessions(input.userId, input.reason, {
          userId: context.user.id,
          username: context.user.username,
          ipAddress: context.ipAddress || null,
        });
      }),

    // Archive user
    archiveUser: authed
      .use(requirePermission("user:archive", permissionService, auditService))
      .input(archiveUserInputSchema)
      .output(archiveUserOutputSchema)
      .handler(async ({ input, context }) => {
        return userService.archiveUser(input.userId, input.reason, {
          userId: context.user.id,
          username: context.user.username,
          ipAddress: context.ipAddress || null,
        });
      }),

    // Restore user
    restoreUser: authed
      .use(requirePermission("user:restore", permissionService, auditService))
      .input(restoreUserInputSchema)
      .output(restoreUserOutputSchema)
      .handler(async ({ input, context }) => {
        return userService.restoreUser(input.userId, input.reason, {
          userId: context.user.id,
          username: context.user.username,
          ipAddress: context.ipAddress || null,
        });
      }),

    // Reset failed attempts
    resetFailedAttempts: authed
      .use(requirePermission("user:unlock", permissionService, auditService))
      .input(resetFailedAttemptsInputSchema)
      .output(resetFailedAttemptsOutputSchema)
      .handler(async ({ input, context }) => {
        return userService.resetFailedAttempts(input.userId, {
          userId: context.user.id,
          username: context.user.username,
          ipAddress: context.ipAddress || null,
        });
      }),

    // View login history
    viewLoginHistory: authed
      .use(
        requirePermission(
          "user:view_login_history",
          permissionService,
          auditService,
        ),
      )
      .input(viewLoginHistoryInputSchema)
      .output(viewLoginHistoryOutputSchema)
      .handler(async ({ input }) => {
        const filters = input.filters ?? {
          startDate: null,
          endDate: null,
          success: null,
          limit: null,
          offset: null,
        };
        const limit = filters.limit ?? 50;
        const offset = filters.offset ?? 0;

        let allLogins: any[] = [];

        // If success filter is true, only get successful logins
        if (filters.success === true) {
          allLogins = await auditService.getAuditLogs({
            userId: input.userId,
            action: "LOGIN_SUCCESS",
            startDate: filters.startDate ?? null,
            endDate: filters.endDate ?? null,
            success: true,
            limit,
            offset,
            branchId: null,
            resource: null,
          });
        }
        // If success filter is false, only get failed logins
        else if (filters.success === false) {
          allLogins = await auditService.getAuditLogs({
            userId: input.userId,
            action: "LOGIN_FAILED",
            startDate: filters.startDate ?? null,
            endDate: filters.endDate ?? null,
            success: false,
            limit,
            offset,
            branchId: null,
            resource: null,
          });
        }
        // If no success filter, get both and combine
        else {
          const logins = await auditService.getAuditLogs({
            userId: input.userId,
            action: "LOGIN_SUCCESS",
            startDate: filters.startDate ?? null,
            endDate: filters.endDate ?? null,
            success: filters.success ?? null,
            limit,
            offset,
            branchId: null,
            resource: null,
          });

          const failedLogins = await auditService.getAuditLogs({
            userId: input.userId,
            action: "LOGIN_FAILED",
            startDate: filters.startDate ?? null,
            endDate: filters.endDate ?? null,
            success: false,
            limit,
            offset,
            branchId: null,
            resource: null,
          });

          // Combine and sort by timestamp
          allLogins = [...logins, ...failedLogins].sort(
            (a, b) => b.timestamp.getTime() - a.timestamp.getTime(),
          );
        }

        // Apply pagination to combined results
        const paginatedLogins = allLogins.slice(0, limit);
        const total = allLogins.length;
        const hasMore = allLogins.length > limit;

        return {
          logins: paginatedLogins,
          total,
          hasMore,
        };
      }),

    // View effective permissions
    viewEffectivePermissions: authed
      .use(
        requirePermission(
          "user:view_permissions",
          permissionService,
          auditService,
        ),
      )
      .input(viewEffectivePermissionsInputSchema)
      .output(viewEffectivePermissionsOutputSchema)
      .handler(async ({ input }) => {
        // Get user with role relation
        const user = await userService.getUserById(input.userId);

        // Get permissions for the user's role
        const permissions = await permissionService.getRolePermissions(
          user.userRole?.id || "",
        );

        return {
          permissions,
          role: user.role,
          total: permissions.length,
        };
      }),

    // Transfer transaction ownership
    transferTransactionOwnership: authed
      .use(
        requirePermission(
          "user:transfer_ownership",
          permissionService,
          auditService,
        ),
      )
      .input(transferTransactionOwnershipInputSchema)
      .output(transferTransactionOwnershipOutputSchema)
      .handler(async ({ input, context }) => {
        const ctx = context as AuthenticatedContext;
        return saleService.transferOwnership(
          input.transactionIds,
          input.fromUserId,
          input.toUserId,
          input.reason,
          {
            userId: ctx.user.id,
            username: ctx.user.username,
            ipAddress: ctx.ipAddress || null,
          },
        );
      }),

    // Export audit trail
    exportAuditTrail: authed
      .use(
        requirePermission("user:export_audit", permissionService, auditService),
      )
      .input(exportAuditTrailInputSchema)
      .output(exportAuditTrailOutputSchema)
      .handler(async ({ input, context }) => {
        const ctx = context as AuthenticatedContext;
        const filters = input.filters || {};
        const limit = 10000; // Hard limit as per acceptance criteria

        // Query audit logs with filters
        const logs = await auditService.getAuditLogs({
          userId: input.userId ?? null,
          action: filters.action ?? null,
          resource: filters.resource ?? null,
          success: filters.success ?? null,
          startDate: filters.startDate ?? null,
          endDate: filters.endDate ?? null,
          limit,
          offset: 0,
          branchId: null,
        });

        // Generate CSV with proper escaping
        const escapeCsvValue = (value: string): string => {
          if (
            value.includes(",") ||
            value.includes('"') ||
            value.includes("\n")
          ) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        };

        // CSV header - columns as per acceptance criteria
        const headers = [
          "Timestamp",
          "User",
          "Action",
          "Resource",
          "Resource ID",
          "Success",
          "IP Address",
          "Details",
        ];

        // CSV rows with ISO 8601 timestamps
        const rows = logs.map((log) => [
          log.timestamp.toISOString(),
          log.username || log.userId || "",
          log.action,
          log.resource,
          log.resourceId || "",
          log.success ? "Yes" : "No",
          log.ipAddress || "",
          log.details || "",
        ]);

        // Build CSV
        const csv = [
          headers.join(","),
          ...rows.map((row) => row.map(escapeCsvValue).join(",")),
        ].join("\n");

        // Generate filename: audit-trail-[userId]-[startDate]-[endDate]-[timestamp].csv
        const userIdPart = input.userId || "all";
        const startDatePart = filters.startDate
          ? filters.startDate.toISOString().split("T")[0]
          : "all";
        const endDatePart = filters.endDate
          ? filters.endDate.toISOString().split("T")[0]
          : "all";
        const timestampPart = new Date().toISOString().replace(/[:.]/g, "-");
        const filename = `audit-trail-${userIdPart}-${startDatePart}-${endDatePart}-${timestampPart}.csv`;

        // Create audit log for the export action
        await auditService.log({
          userId: ctx.user.id,
          username: ctx.user.username,
          branchId: ctx.user.staff?.branchId || null,
          action: "AUDIT_TRAIL_EXPORTED",
          resource: "audit",
          resourceId: input.userId || null,
          details: JSON.stringify({
            filters: input.filters,
            count: logs.length,
            filename,
          }),
          ipAddress: ctx.ipAddress || null,
          userAgent: null,
          success: true,
          errorMessage: null,
        });

        return {
          csv,
          filename,
          count: logs.length,
        };
      }),

    // View held transactions
    viewHeldTransactions: authed
      .use(
        requirePermission(
          "user:view_activity",
          permissionService,
          auditService,
        ),
      )
      .input(viewHeldTransactionsInputSchema)
      .output(viewHeldTransactionsOutputSchema)
      .handler(async ({ input }) => {
        const transactions =
          await heldTransactionDataService.getHeldTransactionsWithFilters({
            branchId: null,
            customerId: null,
            cashierId: input.userId,
            status: "HELD",
            dateFrom: null,
            dateTo: null,
          });

        return {
          transactions,
          total: transactions.length,
        };
      }),

    // Force password change
    forcePasswordChange: authed
      .use(
        requirePermission(
          "user:force_password_change",
          permissionService,
          auditService,
        ),
      )
      .input(forcePasswordChangeInputSchema)
      .output(forcePasswordChangeOutputSchema)
      .handler(async ({ input, context }) => {
        const ctx = context as AuthenticatedContext;
        return userService.forcePasswordChange(input.userId, input.reason, {
          userId: ctx.user.id,
          username: ctx.user.username,
          ipAddress: ctx.ipAddress || null,
        });
      }),

    // Lock user
    lockUser: authed
      .use(requirePermission("user:lock", permissionService, auditService))
      .input(lockUserInputSchema)
      .output(lockUserOutputSchema)
      .handler(async ({ input, context }) => {
        return userService.lockUser(
          input.userId,
          input.reason,
          input.durationHours,
          {
            userId: context.user.id,
            username: context.user.username,
            ipAddress: context.ipAddress || null,
          },
        );
      }),

    // Change user role
    changeUserRole: authed
      .use(
        requirePermission("user:change_role", permissionService, auditService),
      )
      .input(changeUserRoleInputSchema)
      .output(changeUserRoleOutputSchema)
      .handler(async ({ input, context }) => {
        const ctx = context as AuthenticatedContext;

        // Branch-scoped check for managers
        if (ctx.user.role === "MANAGER") {
          const targetUser = await userService.getUserById(input.userId);
          if (targetUser.staff?.branchId !== ctx.user.staff?.branchId) {
            throw new Error(
              "Managers can only change roles for users in their own branch",
            );
          }
        }

        return userService.changeUserRole(
          input.userId,
          input.newRoleId,
          input.reason,
          {
            userId: ctx.user.id,
            username: ctx.user.username,
            ipAddress: ctx.ipAddress || null,
          },
        );
      }),

    // Assign user to branch
    assignUserToBranch: authed
      .use(
        requirePermission(
          "user:assign_branch",
          permissionService,
          auditService,
        ),
      )
      .input(assignUserToBranchInputSchema)
      .output(assignUserToBranchOutputSchema)
      .handler(async ({ input, context }) => {
        const ctx = context as AuthenticatedContext;

        // Branch-scoped check for managers
        if (ctx.user.role === "MANAGER") {
          const targetUser = await userService.getUserById(input.userId);
          if (targetUser.staff?.branchId !== ctx.user.staff?.branchId) {
            throw new Error(
              "Managers can only assign users from their own branch",
            );
          }
        }

        return userService.assignUserToBranch(
          input.userId,
          input.newBranchId,
          input.reason,
          {
            userId: ctx.user.id,
            username: ctx.user.username,
            ipAddress: ctx.ipAddress || null,
          },
        );
      }),
  });
}
