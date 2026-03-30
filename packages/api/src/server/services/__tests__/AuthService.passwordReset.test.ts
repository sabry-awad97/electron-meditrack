import { describe, it, expect, beforeEach, vi } from "vitest";
import { AuthService } from "../AuthService";
import type {
  UserDataService,
  SessionDataService,
  AuditLogDataService,
  PermissionDataService,
  BranchDataService,
  PasswordResetDataService,
} from "@meditrack/db";

/**
 * Unit tests for AuthService password reset functionality
 *
 * Tests cover:
 * - Token generation and storage
 * - User enumeration protection
 * - Token validation (expiration, usage)
 * - Password update
 * - Session invalidation
 * - Audit logging
 */

describe("AuthService - Password Reset", () => {
  let authService: AuthService;
  let mockUserService: UserDataService;
  let mockSessionService: SessionDataService;
  let mockAuditLogService: AuditLogDataService;
  let mockPermissionService: PermissionDataService;
  let mockBranchService: BranchDataService;
  let mockPasswordResetService: PasswordResetDataService;

  beforeEach(() => {
    // Create mock services
    mockUserService = {
      getUserByUsername: vi.fn(),
      getUserById: vi.fn(),
      updatePassword: vi.fn(),
    } as any;

    mockSessionService = {
      invalidateAllUserSessions: vi.fn(),
    } as any;

    mockAuditLogService = {
      createAuditLog: vi.fn(),
    } as any;

    mockPermissionService = {} as any;
    mockBranchService = {} as any;

    mockPasswordResetService = {
      create: vi.fn(),
      findByToken: vi.fn(),
      markAsUsed: vi.fn(),
    } as any;

    // Initialize AuthService with mocks
    authService = new AuthService(
      mockUserService,
      mockSessionService,
      mockAuditLogService,
      mockPermissionService,
      mockBranchService,
      mockPasswordResetService,
    );
  });

  describe("requestPasswordReset", () => {
    it("should generate a secure token for valid user", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        email: "test@example.com",
      };

      vi.mocked(mockUserService.getUserByUsername).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockPasswordResetService.create).mockResolvedValue({
        id: "token-123",
        userId: mockUser.id,
        token: "mock-token",
        expiresAt: new Date(),
        createdAt: new Date(),
        usedAt: null,
      } as any);

      // Act
      const result = await authService.requestPasswordReset({
        usernameOrEmail: "testuser",
      });

      // Assert
      expect(result.token).toBeDefined();
      expect(result.token).toHaveLength(64); // 32 bytes = 64 hex chars
      expect(mockPasswordResetService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockUser.id,
          token: expect.any(String),
          expiresAt: expect.any(Date),
        }),
      );
      expect(mockAuditLogService.createAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockUser.id,
          action: "PASSWORD_RESET_REQUESTED",
          success: true,
        }),
      );
    });

    it("should return fake token for non-existent user (prevent enumeration)", async () => {
      // Arrange
      vi.mocked(mockUserService.getUserByUsername).mockResolvedValue(null);

      // Act
      const result = await authService.requestPasswordReset({
        usernameOrEmail: "nonexistent",
      });

      // Assert
      expect(result.token).toBeDefined();
      expect(result.token).toHaveLength(64);
      expect(mockPasswordResetService.create).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should set token expiration to 1 hour", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
      };

      vi.mocked(mockUserService.getUserByUsername).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockPasswordResetService.create).mockResolvedValue({} as any);

      const beforeTime = Date.now();

      // Act
      await authService.requestPasswordReset({
        usernameOrEmail: "testuser",
      });

      const afterTime = Date.now();

      // Assert
      const createCall = vi.mocked(mockPasswordResetService.create).mock
        .calls[0]?.[0];
      const expiresAt = createCall?.expiresAt.getTime();
      const expectedExpiry = beforeTime + 60 * 60 * 1000; // 1 hour

      expect(expiresAt).toBeGreaterThanOrEqual(expectedExpiry);
      expect(expiresAt).toBeLessThanOrEqual(afterTime + 60 * 60 * 1000);
    });
  });

  describe("resetPasswordWithToken", () => {
    it("should successfully reset password with valid token", async () => {
      // Arrange
      const mockToken = {
        id: "token-123",
        userId: "user-123",
        token: "valid-token",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
        usedAt: null,
      };

      const mockUser = {
        id: "user-123",
        username: "testuser",
        passwordHash: "old-hash",
      };

      vi.mocked(mockPasswordResetService.findByToken).mockResolvedValue(
        mockToken as any,
      );
      vi.mocked(mockUserService.getUserById).mockResolvedValue(mockUser as any);
      vi.mocked(mockUserService.updatePassword).mockResolvedValue(
        undefined as any,
      );
      vi.mocked(mockPasswordResetService.markAsUsed).mockResolvedValue(
        {} as any,
      );
      vi.mocked(mockSessionService.invalidateAllUserSessions).mockResolvedValue(
        0,
      );

      // Act
      await authService.resetPasswordWithToken({
        token: "valid-token",
        newPassword: "NewSecure123!",
      });

      // Assert
      expect(mockPasswordResetService.findByToken).toHaveBeenCalledWith(
        "valid-token",
      );
      expect(mockUserService.updatePassword).toHaveBeenCalledWith(
        mockUser.id,
        expect.any(String), // hashed password
        false,
      );
      expect(mockPasswordResetService.markAsUsed).toHaveBeenCalledWith(
        mockToken.id,
      );
      expect(mockSessionService.invalidateAllUserSessions).toHaveBeenCalledWith(
        mockUser.id,
      );
      expect(mockAuditLogService.createAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockUser.id,
          action: "PASSWORD_RESET_COMPLETED",
          success: true,
        }),
      );
    });

    it("should throw error for invalid token", async () => {
      // Arrange
      vi.mocked(mockPasswordResetService.findByToken).mockResolvedValue(null);

      // Act & Assert
      await expect(
        authService.resetPasswordWithToken({
          token: "invalid-token",
          newPassword: "NewSecure123!",
        }),
      ).rejects.toThrow("Invalid or expired reset token");

      expect(mockUserService.updatePassword).not.toHaveBeenCalled();
      expect(mockPasswordResetService.markAsUsed).not.toHaveBeenCalled();
    });

    it("should throw error for expired token", async () => {
      // Arrange
      const mockToken = {
        id: "token-123",
        userId: "user-123",
        token: "expired-token",
        expiresAt: new Date(Date.now() - 60 * 60 * 1000), // 1 hour ago
        usedAt: null,
      };

      vi.mocked(mockPasswordResetService.findByToken).mockResolvedValue(
        mockToken as any,
      );

      // Act & Assert
      await expect(
        authService.resetPasswordWithToken({
          token: "expired-token",
          newPassword: "NewSecure123!",
        }),
      ).rejects.toThrow("Reset token has expired");

      expect(mockUserService.updatePassword).not.toHaveBeenCalled();
      expect(mockPasswordResetService.markAsUsed).not.toHaveBeenCalled();
    });

    it("should throw error for already used token", async () => {
      // Arrange
      const mockToken = {
        id: "token-123",
        userId: "user-123",
        token: "used-token",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        usedAt: new Date(Date.now() - 30 * 60 * 1000), // Used 30 mins ago
      };

      vi.mocked(mockPasswordResetService.findByToken).mockResolvedValue(
        mockToken as any,
      );

      // Act & Assert
      await expect(
        authService.resetPasswordWithToken({
          token: "used-token",
          newPassword: "NewSecure123!",
        }),
      ).rejects.toThrow("Reset token has already been used");

      expect(mockUserService.updatePassword).not.toHaveBeenCalled();
      expect(mockPasswordResetService.markAsUsed).not.toHaveBeenCalled();
    });

    it("should hash the new password before storing", async () => {
      // Arrange
      const mockToken = {
        id: "token-123",
        userId: "user-123",
        token: "valid-token",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        usedAt: null,
      };

      const mockUser = {
        id: "user-123",
        username: "testuser",
      };

      vi.mocked(mockPasswordResetService.findByToken).mockResolvedValue(
        mockToken as any,
      );
      vi.mocked(mockUserService.getUserById).mockResolvedValue(mockUser as any);
      vi.mocked(mockUserService.updatePassword).mockResolvedValue(
        undefined as any,
      );
      vi.mocked(mockPasswordResetService.markAsUsed).mockResolvedValue(
        {} as any,
      );
      vi.mocked(mockSessionService.invalidateAllUserSessions).mockResolvedValue(
        0,
      );

      const plainPassword = "NewSecure123!";

      // Act
      await authService.resetPasswordWithToken({
        token: "valid-token",
        newPassword: plainPassword,
      });

      // Assert
      const updatePasswordCall = vi.mocked(mockUserService.updatePassword).mock
        .calls[0];
      const hashedPassword = updatePasswordCall?.[1];

      expect(hashedPassword).not.toBe(plainPassword);
      expect(hashedPassword).toMatch(/^\$2[aby]\$\d{2}\$/); // bcrypt hash format
    });

    it("should invalidate all user sessions after password reset", async () => {
      // Arrange
      const mockToken = {
        id: "token-123",
        userId: "user-123",
        token: "valid-token",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        usedAt: null,
      };

      const mockUser = {
        id: "user-123",
        username: "testuser",
      };

      vi.mocked(mockPasswordResetService.findByToken).mockResolvedValue(
        mockToken as any,
      );
      vi.mocked(mockUserService.getUserById).mockResolvedValue(mockUser as any);
      vi.mocked(mockUserService.updatePassword).mockResolvedValue(
        undefined as any,
      );
      vi.mocked(mockPasswordResetService.markAsUsed).mockResolvedValue(
        {} as any,
      );
      vi.mocked(mockSessionService.invalidateAllUserSessions).mockResolvedValue(
        3,
      ); // 3 sessions invalidated

      // Act
      await authService.resetPasswordWithToken({
        token: "valid-token",
        newPassword: "NewSecure123!",
      });

      // Assert
      expect(mockSessionService.invalidateAllUserSessions).toHaveBeenCalledWith(
        mockUser.id,
      );
      expect(
        mockSessionService.invalidateAllUserSessions,
      ).toHaveBeenCalledTimes(1);
    });

    it("should mark token as used after successful reset", async () => {
      // Arrange
      const mockToken = {
        id: "token-123",
        userId: "user-123",
        token: "valid-token",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        usedAt: null,
      };

      const mockUser = {
        id: "user-123",
        username: "testuser",
      };

      vi.mocked(mockPasswordResetService.findByToken).mockResolvedValue(
        mockToken as any,
      );
      vi.mocked(mockUserService.getUserById).mockResolvedValue(mockUser as any);
      vi.mocked(mockUserService.updatePassword).mockResolvedValue(
        undefined as any,
      );
      vi.mocked(mockPasswordResetService.markAsUsed).mockResolvedValue(
        {} as any,
      );
      vi.mocked(mockSessionService.invalidateAllUserSessions).mockResolvedValue(
        0,
      );

      // Act
      await authService.resetPasswordWithToken({
        token: "valid-token",
        newPassword: "NewSecure123!",
      });

      // Assert
      expect(mockPasswordResetService.markAsUsed).toHaveBeenCalledWith(
        mockToken.id,
      );
      expect(mockPasswordResetService.markAsUsed).toHaveBeenCalledTimes(1);
    });

    it("should create audit log for successful password reset", async () => {
      // Arrange
      const mockToken = {
        id: "token-123",
        userId: "user-123",
        token: "valid-token",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        usedAt: null,
      };

      const mockUser = {
        id: "user-123",
        username: "testuser",
      };

      vi.mocked(mockPasswordResetService.findByToken).mockResolvedValue(
        mockToken as any,
      );
      vi.mocked(mockUserService.getUserById).mockResolvedValue(mockUser as any);
      vi.mocked(mockUserService.updatePassword).mockResolvedValue(
        undefined as any,
      );
      vi.mocked(mockPasswordResetService.markAsUsed).mockResolvedValue(
        {} as any,
      );
      vi.mocked(mockSessionService.invalidateAllUserSessions).mockResolvedValue(
        0,
      );

      // Act
      await authService.resetPasswordWithToken({
        token: "valid-token",
        newPassword: "NewSecure123!",
      });

      // Assert
      expect(mockAuditLogService.createAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockUser.id,
          username: mockUser.username,
          action: "PASSWORD_RESET_COMPLETED",
          resource: "auth",
          resourceId: mockUser.id,
          success: true,
          details: expect.stringContaining("allSessionsInvalidated"),
        }),
      );
    });
  });
});
