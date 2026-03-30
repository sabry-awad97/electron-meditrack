import { os } from "@orpc/server";
import {
  loginInputSchema,
  loginResultSchema,
  quickSwitchInputSchema,
  quickSwitchResultSchema,
  changePasswordInputSchema,
  setPinInputSchema,
  validateSessionInputSchema,
  sessionWithUserSchema,
  successResponseSchema,
  requestPasswordResetInputSchema,
  resetPasswordWithTokenInputSchema,
} from "@meditrack/schema";
import type { AuthService } from "../services/AuthService";

/**
 * Authentication router factory
 * Creates router with injected AuthService
 */
export function createAuthRouter(authService: AuthService) {
  return os.router({
    /**
     * Login with username/password
     * Creates new session and returns user with permissions
     */
    login: os
      .input(loginInputSchema)
      .output(loginResultSchema)
      .handler(async ({ input }) => {
        const result = await authService.login({
          username: input.usernameOrEmail,
          password: input.password,
          branchId: input.branchId,
          ipAddress: input.deviceInfo?.ipAddress || null,
          userAgent: input.deviceInfo?.userAgent || null,
          deviceId: input.deviceInfo?.deviceId || null,
          deviceName: input.deviceInfo?.deviceName || null,
        });

        // Check if user must change password
        if (result.user.mustChangePassword) {
          return {
            user: result.user,
            session: result.session,
            token: result.token,
            permissions: result.permissions,
            requirePasswordChange: true,
            redirectTo: "/auth/change-password",
          };
        }

        return {
          user: result.user,
          session: result.session,
          token: result.token,
          requirePasswordChange: null,
          redirectTo: null,
          permissions: result.permissions,
        };
      }),

    /**
     * Quick switch user with PIN
     * Ends current session and creates new session for PIN user
     */
    quickSwitch: os
      .input(quickSwitchInputSchema)
      .output(quickSwitchResultSchema)
      .handler(async ({ input }) => {
        const result = await authService.quickSwitch({
          pin: input.pin,
          currentToken: input.currentToken,
          branchId: input.branchId,
          ipAddress: input.deviceInfo?.ipAddress || null,
          userAgent: input.deviceInfo?.userAgent || null,
          deviceId: input.deviceInfo?.deviceId || null,
          deviceName: input.deviceInfo?.deviceName || null,
        });

        return {
          user: result.user,
          session: result.session,
          token: result.token,
          permissions: result.permissions,
        };
      }),

    /**
     * Logout current user
     * Invalidates session token
     */
    logout: os.output(successResponseSchema).handler(async ({ input }) => {
      // Token should be in input for Electron context
      const token = (input as { token?: string })?.token;
      const ipAddress = null;

      if (!token) {
        throw new Error("No token provided");
      }

      await authService.logout(token, ipAddress);

      return {
        success: true,
        message: "Logged out successfully",
      };
    }),

    /**
     * Validate session token
     * Returns session with user data and permissions if valid, null if invalid/expired
     */
    validateSession: os
      .input(validateSessionInputSchema)
      .output(sessionWithUserSchema.nullable())
      .handler(async ({ input }) => {
        try {
          const sessionWithUser = await authService.validateSession(
            input.token,
          );

          return sessionWithUser;
        } catch (error) {
          return null;
        }
      }),

    /**
     * Change password for current user
     * Requires current password verification
     */
    changePassword: os
      .input(changePasswordInputSchema)
      .output(successResponseSchema)
      .handler(async ({ input }) => {
        // Validate session to get userId
        const sessionWithUser = await authService.validateSession(input.token);

        await authService.changePassword({
          userId: sessionWithUser.user.id,
          currentPassword: input.currentPassword,
          newPassword: input.newPassword,
          ipAddress: null, // TODO: Get from request context
        });

        return {
          success: true,
          message: "Password changed successfully. Please log in again.",
        };
      }),

    /**
     * Set PIN for quick switch
     * Allows user to configure 4-6 digit PIN
     */
    setPin: os
      .input(setPinInputSchema)
      .output(successResponseSchema)
      .handler(async ({ input }) => {
        // Validate session to get userId
        const sessionWithUser = await authService.validateSession(input.token);

        await authService.setPin({
          userId: sessionWithUser.user.id,
          pin: input.pin,
          ipAddress: null, // TODO: Get from request context
        });

        return {
          success: true,
          message: "PIN set successfully",
        };
      }),

    /**
     * Request password reset
     * Generates a secure token for password reset
     */
    requestPasswordReset: os
      .input(requestPasswordResetInputSchema)
      .output(successResponseSchema)
      .handler(async ({ input }) => {
        const result = await authService.requestPasswordReset({
          usernameOrEmail: input.usernameOrEmail,
        });

        // In production, send token via email
        // For now, return it in response for testing/admin use
        return {
          success: true,
          message: "Password reset token generated",
          data: { token: result.token },
        };
      }),

    /**
     * Reset password with token
     * Validates token and updates password
     */
    resetPasswordWithToken: os
      .input(resetPasswordWithTokenInputSchema)
      .output(successResponseSchema)
      .handler(async ({ input }) => {
        await authService.resetPasswordWithToken({
          token: input.token,
          newPassword: input.newPassword,
        });

        return {
          success: true,
          message:
            "Password reset successfully. Please log in with your new password.",
        };
      }),
  });
}
