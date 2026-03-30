import { z } from "zod";
import { auditLogSchema, sessionSchema, userSchema } from "./auth";
import { branchSchema } from "./branch";
import { heldTransactionSchema } from "./cart";

/**
 * User Management Action Schemas
 * Schemas for user management operations (view activity, sessions, etc.)
 */

// ============================================================================
// View Activity Log Schemas
// ============================================================================

/**
 * View activity log input schema
 * Used for fetching user activity logs with filters and pagination
 */
export const viewActivityLogInputSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  filters: z.object({
    startDate: z.coerce.date().nullable(),
    endDate: z.coerce.date().nullable(),
    action: z.string().nullable(),
    success: z.boolean().nullable(),
    limit: z.number().int().positive().nullable(),
    offset: z.number().int().nonnegative().nullable(),
  }),
});

export type ViewActivityLogInput = z.infer<typeof viewActivityLogInputSchema>;

/**
 * View activity log output schema
 * Returns paginated audit logs with metadata
 */
export const viewActivityLogOutputSchema = z.object({
  logs: z.array(auditLogSchema),
  total: z.number().int().nonnegative(),
  hasMore: z.boolean(),
});

export type ViewActivityLogOutput = z.infer<typeof viewActivityLogOutputSchema>;

// ============================================================================
// View Active Sessions Schemas
// ============================================================================

/**
 * Session with branch data schema
 * Extends session with branch information for display
 */
export const sessionWithBranchSchema = sessionSchema.extend({
  branch: branchSchema,
});

export type SessionWithBranch = z.infer<typeof sessionWithBranchSchema>;

/**
 * View active sessions input schema
 * Used for fetching active sessions for a specific user
 */
export const viewActiveSessionsInputSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
});

export type ViewActiveSessionsInput = z.infer<
  typeof viewActiveSessionsInputSchema
>;

/**
 * View active sessions output schema
 * Returns list of active sessions with branch information
 */
export const viewActiveSessionsOutputSchema = z.object({
  sessions: z.array(sessionWithBranchSchema),
});

export type ViewActiveSessionsOutput = z.infer<
  typeof viewActiveSessionsOutputSchema
>;

// ============================================================================
// Revoke All Sessions Schemas
// ============================================================================

/**
 * Revoke all sessions input schema
 * Used for revoking all active sessions for a specific user
 */
export const revokeAllSessionsInputSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  reason: z.string().nullable(),
});

export type RevokeAllSessionsInput = z.infer<
  typeof revokeAllSessionsInputSchema
>;

/**
 * Revoke all sessions output schema
 * Returns the number of sessions revoked and success status
 */
export const revokeAllSessionsOutputSchema = z.object({
  count: z.number().int().nonnegative(),
  success: z.boolean(),
});

export type RevokeAllSessionsOutput = z.infer<
  typeof revokeAllSessionsOutputSchema
>;

// ============================================================================
// Archive User Schemas
// ============================================================================

/**
 * Archive user input schema
 * Used for archiving a user account with optional reason
 */
export const archiveUserInputSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  reason: z.string().nullable(),
});

export type ArchiveUserInput = z.infer<typeof archiveUserInputSchema>;

/**
 * Archive user output schema
 * Returns the archived user and success status
 */
export const archiveUserOutputSchema = z.object({
  user: userSchema,
  success: z.boolean(),
});

export type ArchiveUserOutput = z.infer<typeof archiveUserOutputSchema>;

// ============================================================================
// Restore User Schemas
// ============================================================================

/**
 * Restore user input schema
 * Used for restoring an archived user account with optional reason
 */
export const restoreUserInputSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  reason: z.string().nullable(),
});

export type RestoreUserInput = z.infer<typeof restoreUserInputSchema>;

/**
 * Restore user output schema
 * Returns the restored user and success status
 */
export const restoreUserOutputSchema = z.object({
  user: userSchema,
  success: z.boolean(),
});

export type RestoreUserOutput = z.infer<typeof restoreUserOutputSchema>;

// ============================================================================
// Reset Failed Attempts Schemas
// ============================================================================

/**
 * Reset failed attempts input schema
 * Used for resetting failed login attempts for a user
 */
export const resetFailedAttemptsInputSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
});

export type ResetFailedAttemptsInput = z.infer<
  typeof resetFailedAttemptsInputSchema
>;

/**
 * Reset failed attempts output schema
 * Returns the updated user and success status
 */
export const resetFailedAttemptsOutputSchema = z.object({
  user: userSchema,
  success: z.boolean(),
});

export type ResetFailedAttemptsOutput = z.infer<
  typeof resetFailedAttemptsOutputSchema
>;

// ============================================================================
// View Login History Schemas
// ============================================================================

/**
 * View login history input schema
 * Used for fetching user login history with filters and pagination
 */
export const viewLoginHistoryInputSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  filters: z
    .object({
      startDate: z.coerce.date().nullable(),
      endDate: z.coerce.date().nullable(),
      success: z.boolean().nullable(),
      limit: z.number().int().positive().nullable(),
      offset: z.number().int().nonnegative().nullable(),
    })
    .nullable(),
});

export type ViewLoginHistoryInput = z.infer<typeof viewLoginHistoryInputSchema>;

/**
 * View login history output schema
 * Returns paginated login audit logs with metadata
 */
export const viewLoginHistoryOutputSchema = z.object({
  logins: z.array(auditLogSchema),
  total: z.number().int().nonnegative(),
  hasMore: z.boolean(),
});

export type ViewLoginHistoryOutput = z.infer<
  typeof viewLoginHistoryOutputSchema
>;
// ============================================================================
// View Effective Permissions Schemas
// ============================================================================

/**
 * View effective permissions input schema
 * Used for fetching user's effective permissions
 */
export const viewEffectivePermissionsInputSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
});

export type ViewEffectivePermissionsInput = z.infer<
  typeof viewEffectivePermissionsInputSchema
>;

/**
 * View effective permissions output schema
 * Returns user's permissions with role information
 */
export const viewEffectivePermissionsOutputSchema = z.object({
  permissions: z.array(z.string()),
  role: z.string(),
  total: z.number().int().nonnegative(),
});

export type ViewEffectivePermissionsOutput = z.infer<
  typeof viewEffectivePermissionsOutputSchema
>;

// ============================================================================
// Export Audit Trail Schemas
// ============================================================================

/**
 * Export audit trail input schema
 * Used for exporting audit logs as CSV with filters
 */
export const exportAuditTrailInputSchema = z.object({
  userId: z.string().nullable(),
  filters: z.object({
    startDate: z.coerce.date().nullable(),
    endDate: z.coerce.date().nullable(),
    action: z.string().nullable(),
    resource: z.string().nullable(),
    success: z.boolean().nullable(),
  }),
});

export type ExportAuditTrailInput = z.infer<typeof exportAuditTrailInputSchema>;

/**
 * Export audit trail output schema
 * Returns CSV string with filename and record count
 */
export const exportAuditTrailOutputSchema = z.object({
  csv: z.string(),
  filename: z.string(),
  count: z.number().int().nonnegative(),
});

export type ExportAuditTrailOutput = z.infer<
  typeof exportAuditTrailOutputSchema
>;

// ============================================================================
// View Held Transactions Schemas
// ============================================================================

/**
 * View held transactions input schema
 * Used for fetching user's held transactions
 */
export const viewHeldTransactionsInputSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
});

export type ViewHeldTransactionsInput = z.infer<
  typeof viewHeldTransactionsInputSchema
>;

/**
 * View held transactions output schema
 * Returns held transactions with total count
 */
export const viewHeldTransactionsOutputSchema = z.object({
  transactions: z.array(heldTransactionSchema),
  total: z.number().int().nonnegative(),
});

export type ViewHeldTransactionsOutput = z.infer<
  typeof viewHeldTransactionsOutputSchema
>;

// ============================================================================
// Lock User Schemas
// ============================================================================

/**
 * Lock user input schema
 * Used for locking a user account with duration and reason
 */
export const lockUserInputSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  reason: z.string().nullable(),
  durationHours: z.number().int().positive().nullable(),
});

export type LockUserInput = z.infer<typeof lockUserInputSchema>;

/**
 * Lock user output schema
 * Returns the locked user and success status
 */
export const lockUserOutputSchema = z.object({
  user: userSchema,
  success: z.boolean(),
});

export type LockUserOutput = z.infer<typeof lockUserOutputSchema>;

// ============================================================================
// Force Password Change Schemas
// ============================================================================

/**
 * Force password change input schema
 * Used for forcing a user to change their password on next login
 */
export const forcePasswordChangeInputSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  reason: z.string().nullable(),
});

export type ForcePasswordChangeInput = z.infer<
  typeof forcePasswordChangeInputSchema
>;

/**
 * Force password change output schema
 * Returns the updated user and success status
 */
export const forcePasswordChangeOutputSchema = z.object({
  user: userSchema,
  success: z.boolean(),
});

export type ForcePasswordChangeOutput = z.infer<
  typeof forcePasswordChangeOutputSchema
>;

// ============================================================================
// Assign User to Branch Schemas
// ============================================================================

/**
 * Assign user to branch input schema
 * Used for assigning a user to a different branch
 */
export const assignUserToBranchInputSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  newBranchId: z.string().min(1, "Branch ID is required"),
  reason: z.string().nullable(),
});

export type AssignUserToBranchInput = z.infer<
  typeof assignUserToBranchInputSchema
>;

/**
 * Assign user to branch output schema
 * Returns the updated user and success status
 */
export const assignUserToBranchOutputSchema = z.object({
  user: userSchema,
  success: z.boolean(),
});

export type AssignUserToBranchOutput = z.infer<
  typeof assignUserToBranchOutputSchema
>;

// ============================================================================
// Change User Role Schemas
// ============================================================================

/**
 * Change user role input schema
 * Used for changing a user's role with validation
 */
export const changeUserRoleInputSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  newRoleId: z.string().min(1, "New role ID is required"),
  reason: z.string().nullable(),
});

export type ChangeUserRoleInput = z.infer<typeof changeUserRoleInputSchema>;

/**
 * Change user role output schema
 * Returns the updated user with new role and success status
 */
export const changeUserRoleOutputSchema = z.object({
  user: userSchema,
  success: z.boolean(),
});

export type ChangeUserRoleOutput = z.infer<typeof changeUserRoleOutputSchema>;
