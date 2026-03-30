import { describe, it, expect, beforeEach, vi } from "vitest";
import { UserService } from "../UserService";
import { AuthService } from "../AuthService";
import type {
  UserDataService,
  AuditLogDataService,
  RoleDataService,
  SessionDataService,
} from "@meditrack/db";
import type { ActionContext } from "@meditrack/schema";

/**
 * Unit tests for UserService lockUser functionality
 *
 * Tests cover:
 * - Sets user.lockedUntil timestamp correctly
 * - Cannot lock self (throws error)
 * - Creates audit log: USER_LOCKED with reason, duration, lockedBy
 * - Default duration is 24 hours
 * - Custom duration works
 * - Sessions NOT revoked (lock prevents NEW logins only)
 */

describe("UserService - Lock User", () => {
  let userService: UserService;
  let mockUserDataService: UserDataService;
  let mockAuthService: AuthService;
  let mockAuditLogService: AuditLogDataService;
  let mockRoleService: RoleDataService;
  let mockSessionDataService: SessionDataService;
  let mockBranchDataService: any;

  const mockAuditContext: ActionContext = {
    userId: "admin-123",
    username: "admin",
    ipAddress: "192.168.1.1",
  };

  beforeEach(() => {
    // Create mock services
    mockUserDataService = {
      getUserById: vi.fn(),
      updateLoginTracking: vi.fn(),
    } as any;

    mockAuthService = {} as any;

    mockAuditLogService = {
      createAuditLog: vi.fn(),
    } as any;

    mockRoleService = {} as any;
    mockSessionDataService = {} as any;
    mockBranchDataService = {} as any;

    // Initialize UserService with mocks
    userService = new UserService(
      mockUserDataService,
      mockAuthService,
      mockAuditLogService,
      mockRoleService,
      mockSessionDataService,
      mockBranchDataService,
    );
  });

  describe("lockUser", () => {
    it("should successfully lock a user with default 24 hour duration", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        lockedUntil: null,
        failedLoginAttempts: 0,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockLockedUser = {
        ...mockUser,
        lockedUntil: new Date(Date.now() + 24 * 60 * 60 * 1000),
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockLockedUser as any);
      vi.mocked(mockUserDataService.updateLoginTracking).mockResolvedValue(
        null as any,
      );

      // Act
      const result = await userService.lockUser(
        "user-123",
        "Security violation",
        null, // null = default 24 hours
        mockAuditContext,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.user.lockedUntil).toBeDefined();
      expect(mockUserDataService.updateLoginTracking).toHaveBeenCalledWith(
        "user-123",
        expect.objectContaining({
          lockedUntil: expect.any(Date),
        }),
      );
    });

    it("should lock user with custom duration", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        lockedUntil: null,
        failedLoginAttempts: 0,
        staff: {
          branchId: "branch-123",
        },
      };

      const customDuration = 48; // 48 hours
      const mockLockedUser = {
        ...mockUser,
        lockedUntil: new Date(Date.now() + customDuration * 60 * 60 * 1000),
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockLockedUser as any);
      vi.mocked(mockUserDataService.updateLoginTracking).mockResolvedValue(
        null as any,
      );

      // Act
      const result = await userService.lockUser(
        "user-123",
        "Extended lock",
        customDuration,
        mockAuditContext,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.user.lockedUntil).toBeDefined();
    });

    it("should throw error when trying to lock self", async () => {
      // Arrange
      const selfLockContext: ActionContext = {
        userId: "user-123",
        username: "testuser",
        ipAddress: "192.168.1.1",
      };

      // Act & Assert
      await expect(
        userService.lockUser("user-123", "Test reason", null, selfLockContext),
      ).rejects.toThrow("Cannot lock your own account");

      expect(mockUserDataService.getUserById).not.toHaveBeenCalled();
      expect(mockUserDataService.updateLoginTracking).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should throw error when user does not exist", async () => {
      // Arrange
      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(null);

      // Act & Assert
      await expect(
        userService.lockUser(
          "nonexistent-user",
          "Test reason",
          null,
          mockAuditContext,
        ),
      ).rejects.toThrow("User not found");

      expect(mockUserDataService.updateLoginTracking).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should create audit log with USER_LOCKED action", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        lockedUntil: null,
        failedLoginAttempts: 0,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockLockedUser = {
        ...mockUser,
        lockedUntil: new Date(Date.now() + 24 * 60 * 60 * 1000),
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockLockedUser as any);
      vi.mocked(mockUserDataService.updateLoginTracking).mockResolvedValue(
        null as any,
      );

      // Act
      await userService.lockUser(
        "user-123",
        "Security violation",
        null,
        mockAuditContext,
      );

      // Assert
      expect(mockAuditLogService.createAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockAuditContext.userId,
          username: mockAuditContext.username,
          branchId: "branch-123",
          action: "USER_LOCKED",
          resource: "user",
          resourceId: "user-123",
          success: true,
          ipAddress: mockAuditContext.ipAddress,
          userAgent: null,
          errorMessage: null,
        }),
      );
    });

    it("should include reason, duration, and lockedUntil in audit log details", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        lockedUntil: null,
        failedLoginAttempts: 0,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockLockedUser = {
        ...mockUser,
        lockedUntil: new Date(Date.now() + 24 * 60 * 60 * 1000),
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockLockedUser as any);
      vi.mocked(mockUserDataService.updateLoginTracking).mockResolvedValue(
        null as any,
      );

      const reason = "Security violation";

      // Act
      await userService.lockUser("user-123", reason, null, mockAuditContext);

      // Assert
      const auditLogCall = vi.mocked(mockAuditLogService.createAuditLog).mock
        .calls[0]?.[0];
      const details = JSON.parse(auditLogCall?.details || "{}");

      expect(details.targetUser).toBe("testuser");
      expect(details.reason).toBe(reason);
      expect(details.durationHours).toBe(24);
      expect(details.lockedUntil).toBeDefined();
    });

    it("should handle null reason in audit log", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        lockedUntil: null,
        failedLoginAttempts: 0,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockLockedUser = {
        ...mockUser,
        lockedUntil: new Date(Date.now() + 24 * 60 * 60 * 1000),
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockLockedUser as any);
      vi.mocked(mockUserDataService.updateLoginTracking).mockResolvedValue(
        null as any,
      );

      // Act
      await userService.lockUser("user-123", null, null, mockAuditContext);

      // Assert
      const auditLogCall = vi.mocked(mockAuditLogService.createAuditLog).mock
        .calls[0]?.[0];
      const details = JSON.parse(auditLogCall?.details || "{}");

      expect(details.reason).toBeNull();
    });

    it("should handle user without staff/branchId", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        lockedUntil: null,
        failedLoginAttempts: 0,
        staff: null,
      };

      const mockLockedUser = {
        ...mockUser,
        lockedUntil: new Date(Date.now() + 24 * 60 * 60 * 1000),
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockLockedUser as any);
      vi.mocked(mockUserDataService.updateLoginTracking).mockResolvedValue(
        null as any,
      );

      // Act
      await userService.lockUser(
        "user-123",
        "Test reason",
        null,
        mockAuditContext,
      );

      // Assert
      expect(mockAuditLogService.createAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          branchId: null,
        }),
      );
    });

    it("should NOT revoke sessions when locking user", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        lockedUntil: null,
        failedLoginAttempts: 0,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockLockedUser = {
        ...mockUser,
        lockedUntil: new Date(Date.now() + 24 * 60 * 60 * 1000),
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockLockedUser as any);
      vi.mocked(mockUserDataService.updateLoginTracking).mockResolvedValue(
        null as any,
      );

      // Mock session service to track if it's called
      const mockInvalidateAllUserSessions = vi.fn();
      mockSessionDataService.invalidateAllUserSessions =
        mockInvalidateAllUserSessions;

      // Act
      await userService.lockUser(
        "user-123",
        "Security violation",
        null,
        mockAuditContext,
      );

      // Assert - Sessions should NOT be revoked
      expect(mockInvalidateAllUserSessions).not.toHaveBeenCalled();
    });

    it("should calculate lockedUntil correctly for default duration", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        lockedUntil: null,
        failedLoginAttempts: 0,
        staff: {
          branchId: "branch-123",
        },
      };

      const now = new Date();
      const expectedLockedUntil = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      const mockLockedUser = {
        ...mockUser,
        lockedUntil: expectedLockedUntil,
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockLockedUser as any);
      vi.mocked(mockUserDataService.updateLoginTracking).mockResolvedValue(
        null as any,
      );

      // Act
      await userService.lockUser(
        "user-123",
        "Test reason",
        null,
        mockAuditContext,
      );

      // Assert
      const updateLoginTrackingCall = vi.mocked(
        mockUserDataService.updateLoginTracking,
      ).mock.calls[0];
      const lockedUntil = updateLoginTrackingCall?.[1]?.lockedUntil;

      expect(lockedUntil).toBeInstanceOf(Date);
      // Allow 1 second tolerance for test execution time
      const timeDiff = Math.abs(
        lockedUntil!.getTime() - expectedLockedUntil.getTime(),
      );
      expect(timeDiff).toBeLessThan(1000);
    });
  });
});
