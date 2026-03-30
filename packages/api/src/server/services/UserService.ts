import type {
  UserDataService,
  AuditLogDataService,
  RoleDataService,
  SessionDataService,
  BranchDataService,
  UserWithRelations,
} from "@meditrack/db";
import {
  type CreateUserInput,
  type GetUsersFilters,
  type ActionContext,
  type UpdateUserData,
} from "@meditrack/schema";
import { Logger } from "@meditrack/logger";
import { AuthService } from "./AuthService";
import {
  UserNotFoundError,
  InvalidCredentialsError,
} from "../errors/AuthErrors";

/**
 * User Management Service
 *
 * Handles user CRUD operations and management
 */
export class UserService {
  private readonly logger = new Logger("UserService");

  constructor(
    private userDataService: UserDataService,
    private authService: AuthService,
    private auditLogService: AuditLogDataService,
    private roleService: RoleDataService,
    private sessionDataService: SessionDataService,
    private branchDataService: BranchDataService,
  ) {}

  /**
   * Create a new user
   */
  async createUser(
    input: CreateUserInput,
    createdBy: ActionContext,
  ): Promise<UserWithRelations> {
    this.logger.info("Creating user", {
      username: input.username,
      roleId: input.roleId,
      createdBy: createdBy.userId,
    });

    // Verify role exists
    const role = await this.roleService.getRoleById(input.roleId);
    if (!role) {
      throw new InvalidCredentialsError("Invalid role specified");
    }

    // Hash password
    const passwordHash = await this.authService.hashPassword(input.password);

    // Hash PIN if provided
    let pinHash: string | null = null;
    if (input.pin) {
      pinHash = await this.authService.hashPassword(input.pin);
    }

    // Create user
    const user = await this.userDataService.createUser({
      username: input.username,
      passwordHash,
      pin: pinHash,
      roleId: input.roleId,
      staffId: input.staffId,
      mustChangePassword: input.mustChangePassword ?? true,
      isActive: input.isActive ?? true,
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginIp: null,
    });

    this.logger.info("User created successfully", {
      userId: user.id,
      username: user.username,
    });

    // Log user creation
    await this.auditLogService.createAuditLog({
      userId: createdBy.userId,
      username: createdBy.username,
      branchId: user.staff?.branchId || null,
      action: "USER_CREATED",
      resource: "user",
      resourceId: user.id,
      details: JSON.stringify({
        username: user.username,
        staffId: user.staffId,
        roleId: user.roleId,
      }),
      ipAddress: createdBy.ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });

    return user;
  }

  /**
   * Get users with optional filters
   */
  async getUsers(filters: GetUsersFilters): Promise<UserWithRelations[]> {
    this.logger.info("Getting users", { filters });

    return this.userDataService.getUsers(filters);
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<UserWithRelations> {
    const user = await this.userDataService.getUserById(userId);

    if (!user) {
      throw new UserNotFoundError();
    }

    return user;
  }

  /**
   * Update user
   */
  async updateUser(
    userId: string,
    input: UpdateUserData,
    updatedBy: ActionContext,
  ): Promise<UserWithRelations> {
    this.logger.info("Updating user", {
      userId,
      updatedBy: updatedBy.userId,
    });

    // Verify user exists
    const existingUser = await this.userDataService.getUserById(userId);
    if (!existingUser) {
      throw new UserNotFoundError();
    }

    // Verify role if provided
    if (input.roleId) {
      const role = await this.roleService.getRoleById(input.roleId);
      if (!role) {
        throw new InvalidCredentialsError("Invalid role specified");
      }
    }

    // Update user
    const user = await this.userDataService.updateUser(userId, input);

    this.logger.info("User updated successfully", {
      userId: user.id,
      username: user.username,
    });

    // Log user update
    await this.auditLogService.createAuditLog({
      userId: updatedBy.userId,
      username: updatedBy.username,
      branchId: user.staff?.branchId || null,
      action: "USER_UPDATED",
      resource: "user",
      resourceId: user.id,
      details: JSON.stringify({
        changes: input,
      }),
      ipAddress: updatedBy.ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });

    return user;
  }

  /**
   * Reset user password (admin function)
   */
  async resetPassword(
    userId: string,
    newPassword: string,
    resetBy: ActionContext,
  ): Promise<void> {
    this.logger.info("Resetting user password", {
      userId,
      resetBy: resetBy.userId,
    });

    // Verify user exists
    const user = await this.userDataService.getUserById(userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    // Hash new password
    const passwordHash = await this.authService.hashPassword(newPassword);

    // Update password and set mustChangePassword flag
    await this.userDataService.updatePassword(userId, passwordHash, false);
    await this.userDataService.updateUser(userId, {
      username: null,
      roleId: null,
      isActive: null,
      mustChangePassword: true,
    });

    this.logger.info("Password reset successfully", {
      userId,
    });

    // Log password reset
    await this.auditLogService.createAuditLog({
      userId: resetBy.userId,
      username: resetBy.username,
      branchId: user.staff?.branchId || null,
      action: "PASSWORD_RESET",
      resource: "user",
      resourceId: userId,
      details: JSON.stringify({
        targetUser: user.username,
        mustChangePassword: true,
      }),
      ipAddress: resetBy.ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });
  }

  /**
   * Reset failed login attempts (admin function)
   */
  async resetFailedAttempts(
    userId: string,
    auditContext: ActionContext,
  ): Promise<{ user: UserWithRelations; success: boolean }> {
    this.logger.info("Resetting failed login attempts", {
      userId,
      resetBy: auditContext.userId,
    });

    // Verify user exists
    const user = await this.userDataService.getUserById(userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    // Reset failed attempts and unlock account
    await this.userDataService.updateLoginTracking(userId, {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLogin: null,
      lastLoginIp: null,
    });

    // Get updated user
    const updatedUser = await this.userDataService.getUserById(userId);
    if (!updatedUser) {
      throw new UserNotFoundError();
    }

    this.logger.info("Failed login attempts reset successfully", {
      userId: updatedUser.id,
      username: updatedUser.username,
    });

    // Log failed attempts reset
    await this.auditLogService.createAuditLog({
      userId: auditContext.userId,
      username: auditContext.username,
      branchId: updatedUser.staff?.branchId || null,
      action: "USER_FAILED_ATTEMPTS_RESET",
      resource: "user",
      resourceId: userId,
      details: JSON.stringify({
        targetUser: updatedUser.username,
      }),
      ipAddress: auditContext.ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });

    return { user: updatedUser, success: true };
  }

  /**
   * Archive user (soft delete)
   */
  async archiveUser(
    userId: string,
    reason: string | null,
    auditContext: ActionContext,
  ): Promise<{ user: UserWithRelations; success: boolean }> {
    this.logger.info("Archiving user", {
      userId,
      archivedBy: auditContext.userId,
      reason,
    });

    // Verify user exists
    const user = await this.userDataService.getUserById(userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    // Update user to set isActive to false
    const updatedUser = await this.userDataService.updateUser(userId, {
      username: null,
      roleId: null,
      isActive: false,
      mustChangePassword: null,
    });

    this.logger.info("User archived successfully", {
      userId: updatedUser.id,
      username: updatedUser.username,
    });

    // Log user archive
    await this.auditLogService.createAuditLog({
      userId: auditContext.userId,
      username: auditContext.username,
      branchId: updatedUser.staff?.branchId || null,
      action: "USER_ARCHIVED",
      resource: "user",
      resourceId: userId,
      details: JSON.stringify({
        targetUser: updatedUser.username,
        reason: reason || null,
      }),
      ipAddress: auditContext.ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });

    return { user: updatedUser, success: true };
  }

  /**
   * Restore an archived user
   */
  async restoreUser(
    userId: string,
    reason: string | null,
    auditContext: ActionContext,
  ): Promise<{ user: UserWithRelations; success: boolean }> {
    this.logger.info("Restoring user", {
      userId,
      restoredBy: auditContext.userId,
      reason,
    });

    // Verify user exists
    const user = await this.userDataService.getUserById(userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    // Validate: User must be archived (isActive=false)
    if (user.isActive) {
      throw new Error("Cannot restore user: User is already active");
    }

    // Update user to set isActive to true
    const updatedUser = await this.userDataService.updateUser(userId, {
      username: null,
      roleId: null,
      isActive: true,
      mustChangePassword: null,
    });

    this.logger.info("User restored successfully", {
      userId: updatedUser.id,
      username: updatedUser.username,
    });

    // Log user restore
    await this.auditLogService.createAuditLog({
      userId: auditContext.userId,
      username: auditContext.username,
      branchId: updatedUser.staff?.branchId || null,
      action: "USER_RESTORED",
      resource: "user",
      resourceId: userId,
      details: JSON.stringify({
        targetUser: updatedUser.username,
        reason: reason || null,
      }),
      ipAddress: auditContext.ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });

    return { user: updatedUser, success: true };
  }

  /**
   * Revoke all sessions for a user
   */
  async revokeAllSessions(
    userId: string,
    reason: string | null,
    auditContext: ActionContext,
  ): Promise<{ count: number; success: boolean }> {
    this.logger.info("Revoking all sessions for user", {
      userId,
      reason,
      revokedBy: auditContext.userId,
    });

    // Verify user exists
    const user = await this.getUserById(userId);

    // Invalidate all sessions
    const count =
      await this.sessionDataService.invalidateAllUserSessions(userId);

    this.logger.info("All sessions revoked successfully", {
      userId,
      count,
    });

    // Log session revocation
    await this.auditLogService.createAuditLog({
      userId: auditContext.userId,
      username: auditContext.username,
      branchId: user.staff?.branchId || null,
      action: "USER_SESSIONS_REVOKED",
      resource: "user",
      resourceId: userId,
      details: JSON.stringify({
        targetUser: user.username,
        sessionsRevoked: count,
        reason: reason || "No reason provided",
      }),
      ipAddress: auditContext.ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });

    return { count, success: true };
  }
  /**
   * Lock user account
   */
  async lockUser(
    userId: string,
    reason: string | null,
    durationHours: number | null,
    auditContext: ActionContext,
  ): Promise<{ user: UserWithRelations; success: boolean }> {
    this.logger.info("Locking user account", {
      userId,
      lockedBy: auditContext.userId,
      reason,
      durationHours,
    });

    // Validate: Cannot lock self
    if (userId === auditContext.userId) {
      throw new Error("Cannot lock your own account");
    }

    // Verify user exists
    const user = await this.userDataService.getUserById(userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    // Calculate lockedUntil timestamp
    const duration = durationHours ?? 24; // Default 24 hours
    const lockedUntil = new Date();
    lockedUntil.setHours(lockedUntil.getHours() + duration);

    // Update lockedUntil via updateLoginTracking
    await this.userDataService.updateLoginTracking(userId, {
      failedLoginAttempts: user.failedLoginAttempts,
      lockedUntil,
      lastLogin: null,
      lastLoginIp: null,
    });

    // Get updated user with lockedUntil
    const finalUser = await this.userDataService.getUserById(userId);
    if (!finalUser) {
      throw new UserNotFoundError();
    }

    this.logger.info("User account locked successfully", {
      userId: finalUser.id,
      username: finalUser.username,
      lockedUntil,
    });

    // Log user lock
    await this.auditLogService.createAuditLog({
      userId: auditContext.userId,
      username: auditContext.username,
      branchId: finalUser.staff?.branchId || null,
      action: "USER_LOCKED",
      resource: "user",
      resourceId: userId,
      details: JSON.stringify({
        targetUser: finalUser.username,
        reason: reason || null,
        durationHours: duration,
        lockedUntil: lockedUntil.toISOString(),
      }),
      ipAddress: auditContext.ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });

    return { user: finalUser, success: true };
  }

  /**
   * Force password change for a user
   * Sets mustChangePassword flag and invalidates all sessions
   */
  async forcePasswordChange(
    userId: string,
    reason: string | null,
    auditContext: ActionContext,
  ): Promise<{ user: UserWithRelations; success: boolean }> {
    this.logger.info("Forcing password change for user", {
      userId,
      forcedBy: auditContext.userId,
      reason,
    });

    // Verify user exists
    const user = await this.userDataService.getUserById(userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    // Validate: Cannot force self
    if (userId === auditContext.userId) {
      throw new Error("Cannot force password change for yourself");
    }

    // Set mustChangePassword flag
    const updatedUser = await this.userDataService.updateUser(userId, {
      username: null,
      roleId: null,
      isActive: null,
      mustChangePassword: true,
    });

    // Invalidate all sessions
    await this.sessionDataService.invalidateAllUserSessions(userId);

    this.logger.info("Password change forced successfully", {
      userId: updatedUser.id,
      username: updatedUser.username,
    });

    // Log password change forced
    await this.auditLogService.createAuditLog({
      userId: auditContext.userId,
      username: auditContext.username,
      branchId: updatedUser.staff?.branchId || null,
      action: "USER_PASSWORD_CHANGE_FORCED",
      resource: "user",
      resourceId: userId,
      details: JSON.stringify({
        targetUser: updatedUser.username,
        reason: reason || null,
      }),
      ipAddress: auditContext.ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });

    return { user: updatedUser, success: true };
  }

  /**
   * Change user role
   * Updates user's role with validation and audit logging
   */
  async changeUserRole(
    userId: string,
    newRoleId: string,
    reason: string | null,
    auditContext: ActionContext,
  ): Promise<{ user: UserWithRelations; success: boolean }> {
    this.logger.info("Changing user role", {
      userId,
      newRoleId,
      changedBy: auditContext.userId,
      reason,
    });

    // Verify user exists
    const user = await this.userDataService.getUserById(userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    // Validate: Cannot change own role
    if (userId === auditContext.userId) {
      throw new Error("Cannot change your own role");
    }

    // Validate: New role exists
    const newRole = await this.roleService.getRoleById(newRoleId);
    if (!newRole) {
      throw new Error("New role does not exist");
    }

    // Get current role for audit log
    const currentRole = await this.roleService.getRoleById(user.roleId);
    if (!currentRole) {
      throw new Error("Current role not found");
    }

    // Validate: Cannot demote last admin
    if (currentRole.name === "ADMIN") {
      const adminCount = await this.userDataService.countUsersByRole("ADMIN", {
        isActive: true,
      });
      if (adminCount <= 1) {
        throw new Error(
          "Cannot change role: This is the last active admin account",
        );
      }
    }

    // Update user roleId
    const updatedUser = await this.userDataService.updateUser(userId, {
      username: null,
      roleId: newRoleId,
      isActive: null,
      mustChangePassword: null,
    });

    this.logger.info("User role changed successfully", {
      userId: updatedUser.id,
      username: updatedUser.username,
      oldRole: currentRole.name,
      newRole: newRole.name,
    });

    // Create audit log: USER_ROLE_CHANGED with old/new role details
    await this.auditLogService.createAuditLog({
      userId: auditContext.userId,
      username: auditContext.username,
      branchId: updatedUser.staff?.branchId || null,
      action: "USER_ROLE_CHANGED",
      resource: "user",
      resourceId: userId,
      details: JSON.stringify({
        targetUser: updatedUser.username,
        oldRole: currentRole.name,
        oldRoleId: currentRole.id,
        newRole: newRole.name,
        newRoleId: newRole.id,
        reason: reason || null,
      }),
      ipAddress: auditContext.ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });

    return { user: updatedUser, success: true };
  }

  /**
   * Assign user to branch
   */
  async assignUserToBranch(
    userId: string,
    newBranchId: string,
    reason: string | null,
    auditContext: ActionContext,
  ): Promise<{ user: UserWithRelations; success: boolean }> {
    this.logger.info("Assigning user to branch", {
      userId,
      newBranchId,
      assignedBy: auditContext.userId,
      reason,
    });

    // Verify user exists
    const user = await this.userDataService.getUserById(userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    // Verify new branch exists
    const newBranch = await this.branchDataService.getBranchById(newBranchId);
    if (!newBranch) {
      throw new Error("Branch not found");
    }

    // Get current branch ID
    const currentBranchId = user.staff?.branchId || null;

    // Validate: Not same branch
    if (currentBranchId === newBranchId) {
      throw new Error("User is already assigned to this branch");
    }

    // Update staff member's branch
    if (!user.staff) {
      throw new Error("User has no associated staff member");
    }

    await this.userDataService.updateStaff(user.staff.id, {
      branchId: newBranchId,
    });

    // Fetch updated user with new branch
    const updatedUser = await this.userDataService.getUserById(userId);
    if (!updatedUser) {
      throw new UserNotFoundError();
    }

    this.logger.info("User assigned to branch successfully", {
      userId: updatedUser.id,
      username: updatedUser.username,
      oldBranchId: currentBranchId,
      newBranchId,
    });

    // Log branch assignment
    await this.auditLogService.createAuditLog({
      userId: auditContext.userId,
      username: auditContext.username,
      branchId: newBranchId,
      action: "USER_BRANCH_CHANGED",
      resource: "user",
      resourceId: userId,
      details: JSON.stringify({
        targetUser: updatedUser.username,
        oldBranchId: currentBranchId,
        newBranchId,
        oldBranchName: currentBranchId ? user.staff?.branch?.name : null,
        newBranchName: newBranch.name,
        reason: reason || null,
      }),
      ipAddress: auditContext.ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });

    return { user: updatedUser, success: true };
  }
}
