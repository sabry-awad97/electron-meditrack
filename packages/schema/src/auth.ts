import { z } from "zod";
import { branchSchema } from "./branch";
import { phoneNumberSchema } from "./phone";

/**
 * Authentication & Authorization Schemas
 * Pharmacy POS authentication system with role-based access control
 */

// ============================================================================
// User & Role Schemas
// ============================================================================

/**
 * Role schema
 * Hierarchy: Admin (1) > Manager (2) > Pharmacist (3) > Cashier (4)
 */
export const roleSchema = z.object({
  id: z.string(),
  name: z.string(), // ADMIN, MANAGER, PHARMACIST, CASHIER
  displayName: z.string(),
  description: z.string().nullable(),
  level: z.number(), // 1=Admin, 2=Manager, 3=Pharmacist, 4=Cashier
  isSystem: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Role = z.infer<typeof roleSchema>;

/**
 * Staff member schema with nullable branch relation
 */
export const staffMemberSchema = z.object({
  id: z.string(),
  employeeId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  position: z.string(),
  department: z.string().nullable(),
  branchId: z.string().nullable(),
  hireDate: z.coerce.date(),
  isActive: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  // Nullable relations - populated when included in query
  branch: branchSchema.nullable(),
  phoneNumbers: z.array(phoneNumberSchema).nullable(),
});

export type StaffMember = z.infer<typeof staffMemberSchema>;

/**
 * User role enum
 */
export const userRoleEnum = z.enum([
  "ADMIN",
  "MANAGER",
  "PHARMACIST",
  "CASHIER",
]);

export type UserRoleEnum = z.infer<typeof userRoleEnum>;

/**
 * User schema (pharmacy staff)
 * Matches Prisma User model from database with nullable relations
 */
export const userSchema = z.object({
  id: z.string(),
  username: z.string(),
  passwordHash: z.string(),
  pin: z.string().nullable(),
  staffId: z.string(),
  roleId: z.string(),
  role: userRoleEnum, // UserRole enum from Prisma
  failedLoginAttempts: z.number(),
  lockedUntil: z.coerce.date().nullable(),
  mustChangePassword: z.boolean(),
  lastLoginIp: z.string().nullable(),
  isActive: z.boolean(),
  lastLogin: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  // Nullable relations - populated when included in query
  staff: staffMemberSchema.nullable(),
  userRole: roleSchema.nullable(),
});

export type User = z.infer<typeof userSchema>;
// ============================================================================
// Authentication Input Schemas
// ============================================================================

/**
 * Device info for session tracking
 */
export const deviceInfoSchema = z.object({
  deviceId: z.string().nullable(),
  deviceName: z.string().nullable(),
  ipAddress: z.string().nullable(),
  userAgent: z.string().nullable(),
});

export type DeviceInfo = z.infer<typeof deviceInfoSchema>;

/**
 * Login input schema
 */
export const loginInputSchema = z.object({
  usernameOrEmail: z.string().min(1, "Username or email is required"),
  password: z.string().min(1, "Password is required"),
  branchId: z.string().min(1, "Branch selection is required"),
  deviceInfo: deviceInfoSchema.nullable(),
});

export type LoginInput = z.infer<typeof loginInputSchema>;

/**
 * Quick switch input schema (PIN-based)
 */
export const quickSwitchInputSchema = z.object({
  pin: z.string().regex(/^\d{4,6}$/, "PIN must be 4-6 digits"),
  currentToken: z.string().min(1, "Current token is required"),
  branchId: z.string().min(1, "Branch selection is required"),
  deviceInfo: deviceInfoSchema.nullable(),
});

export type QuickSwitchInput = z.infer<typeof quickSwitchInputSchema>;

/**
 * Change password input schema
 */
export const changePasswordInputSchema = z.object({
  token: z.string().min(1, "Authentication token is required"),
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;

/**
 * Set PIN input schema
 */
export const setPinInputSchema = z.object({
  token: z.string().min(1, "Authentication token is required"),
  pin: z.string().regex(/^\d{4,6}$/, "PIN must be 4-6 digits"),
});

export type SetPinInput = z.infer<typeof setPinInputSchema>;

/**
 * Validate session input schema
 */
export const validateSessionInputSchema = z.object({
  token: z.string().min(1, "Token is required"),
});

export type ValidateSessionInput = z.infer<typeof validateSessionInputSchema>;
// ============================================================================
// Session Schema
// ============================================================================

/**
 * Session schema
 */
export const sessionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  branchId: z.string(),
  token: z.string(),
  deviceId: z.string().nullable(),
  deviceName: z.string().nullable(),
  ipAddress: z.string().nullable(),
  userAgent: z.string().nullable(),
  expiresAt: z.coerce.date(),
  lastActivityAt: z.coerce.date(),
  isActive: z.boolean(),
  createdAt: z.coerce.date(),
});

export type Session = z.infer<typeof sessionSchema>;

/**
 * Session with user data schema
 * Used for validateSession response
 */
export const sessionWithUserSchema = sessionSchema.extend({
  user: userSchema,
  permissions: z.array(z.string()),
});

export type SessionWithUser = z.infer<typeof sessionWithUserSchema>;

// ============================================================================
// Authentication Output Schemas
// ============================================================================

/**
 * Login result schema
 */
export const loginResultSchema = z.object({
  user: userSchema,
  session: sessionSchema,
  token: z.string(),
  permissions: z.array(z.string()),
  requirePasswordChange: z.boolean().nullable(),
  redirectTo: z.string().nullable(),
});

export type LoginResult = z.infer<typeof loginResultSchema>;

/**
 * Quick switch result schema
 */
export const quickSwitchResultSchema = z.object({
  user: userSchema,
  session: sessionSchema,
  token: z.string(),
  permissions: z.array(z.string()),
});

export type QuickSwitchResult = z.infer<typeof quickSwitchResultSchema>;

/**
 * Success response schema
 */
export const successResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().nullable(),
});

export type SuccessResponse = z.infer<typeof successResponseSchema>;

// ============================================================================
// Permission Schema
// ============================================================================

/**
 * Permission schema
 * Format: resource:action (e.g., "sale:void", "inventory:adjust")
 */
export const permissionSchema = z.object({
  id: z.string(),
  name: z.string(), // resource:action
  resource: z.string(),
  action: z.string(),
  description: z.string().nullable(),
  createdAt: z.coerce.date(),
});

export type Permission = z.infer<typeof permissionSchema>;

// ============================================================================
// Password Reset Schemas
// ============================================================================

/**
 * Password reset token schema
 */
export const passwordResetTokenSchema = z.object({
  id: z.string(),
  userId: z.string(),
  token: z.string(),
  expiresAt: z.coerce.date(),
  usedAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
});

export type PasswordResetToken = z.infer<typeof passwordResetTokenSchema>;

/**
 * Request password reset input schema
 */
export const requestPasswordResetInputSchema = z.object({
  usernameOrEmail: z.string().min(1, "Username or email is required"),
});

export type RequestPasswordResetInput = z.infer<
  typeof requestPasswordResetInputSchema
>;

/**
 * Reset password with token input schema
 */
export const resetPasswordWithTokenInputSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export type ResetPasswordWithTokenInput = z.infer<
  typeof resetPasswordWithTokenInputSchema
>;

// ============================================================================
// Common Context Schemas
// ============================================================================

/**
 * Action context schema
 * Used for tracking who performed an action
 */
export const actionContextSchema = z.object({
  userId: z.string(),
  username: z.string(),
  ipAddress: z.string().nullable(),
});

export type ActionContext = z.infer<typeof actionContextSchema>;

// ============================================================================
// Internal Service Schemas (for AuthService methods)
// ============================================================================

/**
 * Login service input schema (internal)
 * Used by AuthService.login method
 */
export const loginServiceInputSchema = z.object({
  username: z.string(),
  password: z.string(),
  branchId: z.string(),
  ipAddress: z.string().nullable(),
  userAgent: z.string().nullable(),
  deviceId: z.string().nullable(),
  deviceName: z.string().nullable(),
});

export type LoginServiceInput = z.infer<typeof loginServiceInputSchema>;

/**
 * Change password service input schema (internal)
 * Used by AuthService.changePassword method
 */
export const changePasswordServiceInputSchema = z.object({
  userId: z.string(),
  currentPassword: z.string(),
  newPassword: z.string(),
  ipAddress: z.string().nullable(),
});

export type ChangePasswordServiceInput = z.infer<
  typeof changePasswordServiceInputSchema
>;

/**
 * Set PIN service input schema (internal)
 * Used by AuthService.setPin method
 */
export const setPinServiceInputSchema = z.object({
  userId: z.string(),
  pin: z.string(),
  ipAddress: z.string().nullable(),
});

export type SetPinServiceInput = z.infer<typeof setPinServiceInputSchema>;

/**
 * Quick switch service input schema (internal)
 * Used by AuthService.quickSwitch method
 */
export const quickSwitchServiceInputSchema = z.object({
  pin: z.string(),
  currentToken: z.string(),
  branchId: z.string(),
  ipAddress: z.string().nullable(),
  userAgent: z.string().nullable(),
  deviceId: z.string().nullable(),
  deviceName: z.string().nullable(),
});

export type QuickSwitchServiceInput = z.infer<
  typeof quickSwitchServiceInputSchema
>;

// ============================================================================
// User Management Schemas
// ============================================================================

/**
 * Create user input schema
 */
export const createUserInputSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(8),
  roleId: z.string().uuid(),
  staffId: z.string().uuid(),
  pin: z
    .string()
    .regex(/^\d{4,6}$/)
    .nullable(),
  mustChangePassword: z.boolean().nullable(),
  isActive: z.boolean().nullable(),
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;

/**
 * Update user input schema
 */
export const updateUserInputSchema = z.object({
  id: z.string().uuid(),
  data: z.object({
    username: z.string().min(3).max(50).nullable(),
    roleId: z.string().uuid().nullable(),
    isActive: z.boolean().nullable(),
    mustChangePassword: z.boolean().nullable(),
  }),
});

export type UpdateUserInput = z.infer<typeof updateUserInputSchema>;

/**
 * Update user data schema (just the data part)
 */
export const updateUserDataSchema = z.object({
  username: z.string().min(3).max(50).nullable(),
  roleId: z.string().uuid().nullable(),
  isActive: z.boolean().nullable(),
  mustChangePassword: z.boolean().nullable(),
});

export type UpdateUserData = z.infer<typeof updateUserDataSchema>;

/**
 * Get users filters schema
 */
export const getUsersFiltersSchema = z.object({
  roleId: z.string().uuid().nullable(),
  staffId: z.string().uuid().nullable(),
  isActive: z.boolean().nullable(),
  search: z.string().nullable(),
});

export type GetUsersFilters = z.infer<typeof getUsersFiltersSchema>;

/**
 * Reset password input schema
 */
export const resetPasswordInputSchema = z.object({
  userId: z.string().uuid(),
  newPassword: z.string().min(8),
});

export type ResetPasswordInput = z.infer<typeof resetPasswordInputSchema>;

// ============================================================================
// Audit Log Schemas
// ============================================================================

/**
 * Audit log schema
 */
export const auditLogSchema = z.object({
  id: z.string(),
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
  timestamp: z.coerce.date(),
});

export type AuditLog = z.infer<typeof auditLogSchema>;

/**
 * Audit log filters schema
 */
export const auditLogFiltersSchema = z.object({
  userId: z.string().nullable(),
  action: z.string().nullable(),
  resource: z.string().nullable(),
  startDate: z.coerce.date().nullable(),
  endDate: z.coerce.date().nullable(),
  success: z.boolean().nullable(),
});

export type AuditLogFilters = z.infer<typeof auditLogFiltersSchema>;

/**
 * Create audit log input schema
 */
export const createAuditLogInputSchema = z.object({
  userId: z.string(),
  username: z.string().nullable(),
  action: z.string(),
  resource: z.string(),
  resourceId: z.string().nullable(),
  branchId: z.string().nullable(),
  ipAddress: z.string().nullable(),
  userAgent: z.string().nullable(),
  details: z.string().nullable(),
  success: z.boolean().nullable(),
  errorMessage: z.string().nullable(),
});

export type CreateAuditLogInput = z.infer<typeof createAuditLogInputSchema>;

/**
 * Compliance report schema
 */
export const complianceReportSchema = z.object({
  period: z.object({
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
  }),
  summary: z.object({
    totalActions: z.number(),
    failedActions: z.number(),
    criticalActions: z.number(),
    uniqueUsers: z.number(),
  }),
  actionsByUser: z.array(
    z.object({
      userId: z.string(),
      username: z.string(),
      totalActions: z.number(),
      failedActions: z.number(),
    }),
  ),
  actionsByResource: z.array(
    z.object({
      resource: z.string(),
      totalActions: z.number(),
      failedActions: z.number(),
    }),
  ),
  securityEvents: z.array(
    z.object({
      timestamp: z.coerce.date(),
      userId: z.string(),
      username: z.string(),
      action: z.string(),
      details: z.string(),
    }),
  ),
});

export type ComplianceReport = z.infer<typeof complianceReportSchema>;
