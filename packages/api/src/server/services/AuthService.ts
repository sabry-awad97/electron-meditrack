import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import type {
  SessionDataService,
  AuditLogDataService,
  PermissionDataService,
  UserDataService,
  BranchDataService,
  PasswordResetDataService,
  UserWithRelations,
} from "@meditrack/db";
import {
  type LoginServiceInput,
  type ChangePasswordServiceInput,
  type SetPinServiceInput,
  type QuickSwitchServiceInput,
  type LoginResult,
  type QuickSwitchResult,
  type SessionWithUser,
  type RequestPasswordResetInput,
  type ResetPasswordWithTokenInput,
} from "@meditrack/schema";
import { Logger } from "@meditrack/logger";
import { PASSWORD_CONFIG, JWT_CONFIG, LOCKOUT_CONFIG } from "../constants/auth";
import {
  InvalidCredentialsError,
  AccountLockedError,
  InvalidTokenError,
  SessionNotFoundError,
  UserNotFoundError,
  UserInactiveError,
} from "../errors/AuthErrors";

/**
 * Authentication Service
 *
 * Handles user authentication, session management, and security
 */
export class AuthService {
  private readonly logger = new Logger("AuthService");

  constructor(
    private userService: UserDataService,
    private sessionService: SessionDataService,
    private auditLogService: AuditLogDataService,
    private permissionService: PermissionDataService,
    private branchService: BranchDataService,
    private passwordResetService: PasswordResetDataService,
  ) {}

  /**
   * Hash a password using bcryptjs
   */
  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, PASSWORD_CONFIG.SALT_ROUNDS);
  }

  /**
   * Verify a password against a hash
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Track failed login attempt and lock account if necessary
   */
  async trackFailedLogin(
    userId: string,
    ipAddress: string | null,
  ): Promise<void> {
    const user = await this.userService.getUserById(userId);

    if (!user) return;

    const failedAttempts = user.failedLoginAttempts + 1;
    const shouldLock = failedAttempts >= LOCKOUT_CONFIG.MAX_FAILED_ATTEMPTS;

    await this.userService.incrementFailedAttempts(
      userId,
      shouldLock,
      LOCKOUT_CONFIG.LOCKOUT_DURATION_MS,
    );

    // Log failed attempt
    await this.auditLogService.createAuditLog({
      userId,
      username: user.username,
      branchId: null,
      action: "LOGIN_FAILED",
      resource: "auth",
      resourceId: userId,
      details: JSON.stringify({ failedAttempts }),
      ipAddress,
      userAgent: null,
      success: false,
      errorMessage: null,
    });
  }

  /**
   * Login user with username and password
   */
  async login(input: LoginServiceInput): Promise<LoginResult> {
    this.logger.info("Login attempt", {
      username: input.username,
      branchId: input.branchId,
      ipAddress: input.ipAddress,
    });

    // Find user by username
    const user = await this.userService.getUserByUsername(input.username);

    if (!user) {
      this.logger.warn("Login failed - user not found", {
        username: input.username,
      });
      throw new InvalidCredentialsError();
    }

    // Check if user is active
    if (!user.isActive) {
      this.logger.warn("Login failed - user inactive", {
        username: input.username,
        userId: user.id,
      });
      throw new UserInactiveError();
    }

    // Check if account is locked
    if (user.lockedUntil && new Date() < user.lockedUntil) {
      this.logger.warn("Login failed - account locked", {
        username: input.username,
        userId: user.id,
        lockedUntil: user.lockedUntil,
      });
      throw new AccountLockedError(
        `Account is locked until ${user.lockedUntil.toISOString()}`,
        user.lockedUntil,
      );
    }

    // Verify password
    const isValidPassword = await this.verifyPassword(
      input.password,
      user.passwordHash,
    );

    if (!isValidPassword) {
      this.logger.warn("Login failed - invalid password", {
        username: input.username,
        userId: user.id,
      });
      await this.trackFailedLogin(user.id, input.ipAddress);
      throw new InvalidCredentialsError();
    }

    // Reset failed login attempts on successful login
    if (LOCKOUT_CONFIG.RESET_ON_SUCCESS && user.failedLoginAttempts > 0) {
      await this.userService.resetFailedAttempts(user.id, input.ipAddress);
    }

    // Look up branch by code to get the UUID
    const branch = await this.branchService.getBranchByCode(input.branchId);

    if (!branch) {
      this.logger.warn("Login failed - invalid branch", {
        username: input.username,
        branchCode: input.branchId,
      });
      throw new InvalidCredentialsError("Invalid branch selected");
    }

    // Generate JWT token first (we'll use it as the session token)
    const sessionToken = jwt.sign(
      { userId: user.id, timestamp: Date.now() },
      process.env.JWT_SECRET || "dev-secret-change-in-production",
      {
        expiresIn: JWT_CONFIG.EXPIRES_IN,
        issuer: JWT_CONFIG.ISSUER,
        audience: JWT_CONFIG.AUDIENCE,
      },
    );

    // Create session with the branch UUID
    const session = await this.sessionService.createSession({
      userId: user.id,
      branchId: branch.id, // Use the branch UUID, not the code
      token: sessionToken,
      deviceId: input.deviceId,
      deviceName: input.deviceName,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      lastActivityAt: new Date(),
      isActive: true,
    });

    this.logger.info("Login successful", {
      username: input.username,
      userId: user.id,
      sessionId: session.id,
      branchId: branch.id,
      branchCode: branch.code,
    });

    // Log successful login
    await this.auditLogService.createAuditLog({
      userId: user.id,
      username: user.username,
      branchId: branch.id, // Use the branch UUID for audit log
      action: "LOGIN_SUCCESS",
      resource: "auth",
      resourceId: user.id,
      details: JSON.stringify({
        sessionId: session.id,
        branchCode: branch.code,
      }),
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      success: true,
      errorMessage: null,
    });

    // Get permissions for user's role
    const permissions = await this.permissionService.getPermissionNamesForRole(
      user.roleId,
    );

    return {
      user,
      session,
      token: sessionToken,
      permissions,
      requirePasswordChange: null,
      redirectTo: null,
    };
  }

  /**
   * Logout user and invalidate session
   */
  async logout(token: string, ipAddress: string | null): Promise<void> {
    const session = await this.sessionService.getSessionByToken(token);

    if (!session) {
      throw new SessionNotFoundError();
    }

    // Get user for audit log
    const user = await this.userService.getUserById(session.userId);

    // Invalidate session
    await this.sessionService.invalidateSession(token);

    // Log logout
    await this.auditLogService.createAuditLog({
      userId: session.userId,
      username: user?.username || null,
      branchId: session.branchId,
      action: "LOGOUT",
      resource: "auth",
      resourceId: session.userId,
      details: JSON.stringify({ sessionId: session.id }),
      ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });
  }

  /**
   * Validate session and return user
   */
  async validateSession(token: string): Promise<SessionWithUser> {
    try {
      // Verify JWT token
      jwt.verify(
        token,
        process.env.JWT_SECRET || "dev-secret-change-in-production",
        {
          issuer: JWT_CONFIG.ISSUER,
          audience: JWT_CONFIG.AUDIENCE,
        },
      );

      // Get session from database using token (includes user data)
      const sessionWithUser =
        await this.sessionService.getSessionByToken(token);

      if (!sessionWithUser || !sessionWithUser.isActive) {
        throw new SessionNotFoundError();
      }

      // Check if session is expired
      if (new Date() > sessionWithUser.expiresAt) {
        await this.sessionService.invalidateSession(token);
        throw new SessionNotFoundError("Session has expired");
      }

      // Check if user is active
      if (!sessionWithUser.user.isActive) {
        throw new UserInactiveError();
      }

      // Get full user data with relations
      const user = await this.userService.getUserById(sessionWithUser.userId);

      if (!user) {
        throw new UserNotFoundError();
      }

      // Update session last activity
      await this.sessionService.updateSessionActivity(sessionWithUser.id);

      // Get permissions for user's role
      const permissions =
        await this.permissionService.getPermissionNamesForRole(user.roleId);

      // Extract session without user relation for return type
      const { user: _user, ...session } = sessionWithUser;

      return { ...session, user, permissions };
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new InvalidTokenError();
      }
      throw error;
    }
  }

  /**
   * Change user password
   * Requires current password verification
   */
  async changePassword(input: ChangePasswordServiceInput): Promise<void> {
    this.logger.info("Password change attempt", {
      userId: input.userId,
      ipAddress: input.ipAddress,
    });

    // Get user
    const user = await this.userService.getUserById(input.userId);

    if (!user) {
      throw new UserNotFoundError();
    }

    // Check if password change was forced
    const wasForced = user.mustChangePassword;

    // Verify current password
    const isValidPassword = await this.verifyPassword(
      input.currentPassword,
      user.passwordHash,
    );

    if (!isValidPassword) {
      this.logger.warn("Password change failed - invalid current password", {
        userId: input.userId,
      });
      throw new InvalidCredentialsError("Current password is incorrect");
    }

    // Hash new password
    const newPasswordHash = await this.hashPassword(input.newPassword);

    // Update password and clear mustChangePassword flag
    await this.userService.updatePassword(input.userId, newPasswordHash, true);

    // Invalidate all existing sessions for security
    await this.sessionService.invalidateAllUserSessions(input.userId);

    this.logger.info("Password changed successfully", {
      userId: input.userId,
    });

    // Log password change
    await this.auditLogService.createAuditLog({
      userId: input.userId,
      username: user.username,
      branchId: null,
      action: "PASSWORD_CHANGED",
      resource: "auth",
      resourceId: input.userId,
      details: JSON.stringify({
        allSessionsInvalidated: true,
        forced: wasForced,
      }),
      ipAddress: input.ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });
  }

  /**
   * Set PIN for quick switch
   */
  async setPin(input: SetPinServiceInput): Promise<void> {
    this.logger.info("Set PIN attempt", {
      userId: input.userId,
      ipAddress: input.ipAddress,
    });

    // Get user
    const user = await this.userService.getUserById(input.userId);

    if (!user) {
      throw new UserNotFoundError();
    }

    // Hash PIN (same as password for security)
    const pinHash = await this.hashPassword(input.pin);

    // Update user PIN
    await this.userService.updatePin(input.userId, pinHash);

    this.logger.info("PIN set successfully", {
      userId: input.userId,
    });

    // Log PIN change
    await this.auditLogService.createAuditLog({
      userId: input.userId,
      username: user.username,
      branchId: null,
      action: "PIN_SET",
      resource: "auth",
      resourceId: input.userId,
      details: null,
      ipAddress: input.ipAddress,
      userAgent: null,
      success: true,
      errorMessage: null,
    });
  }

  /**
   * Get permissions for a user
   */
  async getPermissions(userId: string): Promise<string[]> {
    const user = await this.userService.getUserById(userId);

    if (!user) {
      throw new UserNotFoundError();
    }

    return this.permissionService.getPermissionNamesForRole(user.roleId);
  }

  /**
   * Quick switch user with PIN
   * Ends current session and creates new session for PIN user
   */
  async quickSwitch(
    input: QuickSwitchServiceInput,
  ): Promise<QuickSwitchResult> {
    this.logger.info("Quick switch attempt", {
      branchId: input.branchId,
      ipAddress: input.ipAddress,
    });

    // Find user by PIN
    const users = await this.userService.getUsersWithPin();

    // Find user with matching PIN
    let matchedUser: UserWithRelations | null = null;
    for (const user of users) {
      if (user.pin && (await this.verifyPassword(input.pin, user.pin))) {
        matchedUser = user;
        break;
      }
    }

    if (!matchedUser) {
      this.logger.warn("Quick switch failed - invalid PIN");
      throw new InvalidCredentialsError("Invalid PIN");
    }

    // Invalidate current session
    try {
      await this.sessionService.invalidateSession(input.currentToken);
    } catch (error) {
      // Continue even if current session invalidation fails
      this.logger.warn("Failed to invalidate current session", { error });
    }

    // Look up branch by code to get the UUID
    const branch = await this.branchService.getBranchByCode(input.branchId);

    if (!branch) {
      this.logger.warn("Quick switch failed - invalid branch", {
        branchCode: input.branchId,
      });
      throw new InvalidCredentialsError("Invalid branch selected");
    }

    // Generate new JWT token
    const sessionToken = jwt.sign(
      { userId: matchedUser.id, timestamp: Date.now() },
      process.env.JWT_SECRET || "dev-secret-change-in-production",
      {
        expiresIn: JWT_CONFIG.EXPIRES_IN,
        issuer: JWT_CONFIG.ISSUER,
        audience: JWT_CONFIG.AUDIENCE,
      },
    );

    // Create new session
    const session = await this.sessionService.createSession({
      userId: matchedUser.id,
      branchId: branch.id,
      token: sessionToken,
      deviceId: input.deviceId,
      deviceName: input.deviceName,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      lastActivityAt: new Date(),
      isActive: true,
    });

    this.logger.info("Quick switch successful", {
      userId: matchedUser.id,
      username: matchedUser.username,
      sessionId: session.id,
      branchId: branch.id,
    });

    // Log quick switch
    await this.auditLogService.createAuditLog({
      userId: matchedUser.id,
      username: matchedUser.username,
      branchId: branch.id,
      action: "QUICK_SWITCH",
      resource: "auth",
      resourceId: matchedUser.id,
      details: JSON.stringify({
        sessionId: session.id,
        branchCode: branch.code,
      }),
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      success: true,
      errorMessage: null,
    });

    // Get permissions for user's role
    const permissions = await this.permissionService.getPermissionNamesForRole(
      matchedUser.roleId,
    );

    return {
      user: matchedUser,
      session,
      token: sessionToken,
      permissions,
    };
  }

  /**
   * Request password reset
   * Generates a secure token and stores it in the database
   */
  async requestPasswordReset(
    input: RequestPasswordResetInput,
  ): Promise<{ token: string }> {
    this.logger.info("Password reset requested", {
      usernameOrEmail: input.usernameOrEmail,
    });

    // Find user by username or email
    const user = await this.userService.getUserByUsername(
      input.usernameOrEmail,
    );

    if (!user) {
      // Don't reveal if user exists for security
      this.logger.warn("Password reset requested for non-existent user", {
        usernameOrEmail: input.usernameOrEmail,
      });
      // Return a fake token to prevent user enumeration
      return { token: crypto.randomBytes(32).toString("hex") };
    }

    // Generate secure reset token
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Store token in database
    await this.passwordResetService.create({
      userId: user.id,
      token,
      expiresAt,
    });

    this.logger.info("Password reset token generated", {
      userId: user.id,
      username: user.username,
      expiresAt,
    });

    // Log password reset request
    await this.auditLogService.createAuditLog({
      userId: user.id,
      username: user.username,
      branchId: null,
      action: "PASSWORD_RESET_REQUESTED",
      resource: "auth",
      resourceId: user.id,
      details: JSON.stringify({ expiresAt }),
      ipAddress: null,
      userAgent: null,
      success: true,
      errorMessage: null,
    });

    return { token };
  }

  /**
   * Reset password with token
   * Validates token, updates password, and invalidates all sessions
   */
  async resetPasswordWithToken(
    input: ResetPasswordWithTokenInput,
  ): Promise<void> {
    this.logger.info("Password reset with token attempt");

    // Find valid token
    const resetToken = await this.passwordResetService.findByToken(input.token);

    if (!resetToken) {
      this.logger.warn("Password reset failed - invalid token");
      throw new InvalidTokenError("Invalid or expired reset token");
    }

    // Check if token is expired
    if (new Date() > resetToken.expiresAt) {
      this.logger.warn("Password reset failed - expired token", {
        userId: resetToken.userId,
        expiresAt: resetToken.expiresAt,
      });
      throw new InvalidTokenError("Reset token has expired");
    }

    // Check if token is already used
    if (resetToken.usedAt) {
      this.logger.warn("Password reset failed - token already used", {
        userId: resetToken.userId,
        usedAt: resetToken.usedAt,
      });
      throw new InvalidTokenError("Reset token has already been used");
    }

    // Get user
    const user = await this.userService.getUserById(resetToken.userId);

    if (!user) {
      throw new UserNotFoundError();
    }

    // Hash new password
    const newPasswordHash = await this.hashPassword(input.newPassword);

    // Update password
    await this.userService.updatePassword(
      resetToken.userId,
      newPasswordHash,
      false,
    );

    // Mark token as used
    await this.passwordResetService.markAsUsed(resetToken.id);

    // Invalidate all existing sessions for security
    await this.sessionService.invalidateAllUserSessions(resetToken.userId);

    this.logger.info("Password reset successful", {
      userId: resetToken.userId,
      username: user.username,
    });

    // Log password reset
    await this.auditLogService.createAuditLog({
      userId: resetToken.userId,
      username: user.username,
      branchId: null,
      action: "PASSWORD_RESET_COMPLETED",
      resource: "auth",
      resourceId: resetToken.userId,
      details: JSON.stringify({ allSessionsInvalidated: true }),
      ipAddress: null,
      userAgent: null,
      success: true,
      errorMessage: null,
    });
  }
}
