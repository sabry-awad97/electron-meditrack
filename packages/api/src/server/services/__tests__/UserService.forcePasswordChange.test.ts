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
 * Unit tests for UserService forcePasswordChange functionality
 *
 * Tests cover:
 * - Sets user.mustChangePassword = true
 * - Invalidates all user sessions
 * - Creates audit log: USER_PASSWORD_CHANGE_FORCED
 * - Validates user exists
 * - Prevents forcing self
 * - Handles optional reason parameter
 */

describe("UserService - Force Password Change", () => {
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
      updateUser: vi.fn(),
    } as any;

    mockAuthService = {} as any;

    mockAuditLogService = {
      createAuditLog: vi.fn(),
    } as any;

    mockRoleService = {} as any;

    mockSessionDataService = {
      invalidateAllUserSessions: vi.fn(),
    } as any;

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

  describe("forcePasswordChange", () => {
    it("should set mustChangePassword flag to true", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        mustChangePassword: false,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockUpdatedUser = {
        ...mockUser,
        mustChangePassword: true,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockUpdatedUser as any,
      );
      vi.mocked(
        mockSessionDataService.invalidateAllUserSessions,
      ).mockResolvedValue(2);

      // Act
      const result = await userService.forcePasswordChange(
        "user-123",
        "Security policy update",
        mockAuditContext,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.user.mustChangePassword).toBe(true);
      expect(mockUserDataService.updateUser).toHaveBeenCalledWith("user-123", {
        username: null,
        roleId: null,
        isActive: null,
        mustChangePassword: true,
      });
    });

    it("should invalidate all user sessions", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        mustChangePassword: false,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockUpdatedUser = {
        ...mockUser,
        mustChangePassword: true,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockUpdatedUser as any,
      );
      vi.mocked(
        mockSessionDataService.invalidateAllUserSessions,
      ).mockResolvedValue(3);

      // Act
      await userService.forcePasswordChange(
        "user-123",
        "Security policy update",
        mockAuditContext,
      );

      // Assert
      expect(
        mockSessionDataService.invalidateAllUserSessions,
      ).toHaveBeenCalledWith("user-123");
    });

    it("should throw error when trying to force self", async () => {
      // Arrange
      const mockUser = {
        id: "admin-123",
        username: "admin",
        mustChangePassword: false,
        staff: {
          branchId: "branch-123",
        },
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );

      // Act & Assert
      await expect(
        userService.forcePasswordChange(
          "admin-123", // Same as mockAuditContext.userId
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("Cannot force password change for yourself");

      expect(mockUserDataService.updateUser).not.toHaveBeenCalled();
      expect(
        mockSessionDataService.invalidateAllUserSessions,
      ).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should throw error when user does not exist", async () => {
      // Arrange
      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(null);

      // Act & Assert
      await expect(
        userService.forcePasswordChange(
          "nonexistent-user",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("User not found");

      expect(mockUserDataService.updateUser).not.toHaveBeenCalled();
      expect(
        mockSessionDataService.invalidateAllUserSessions,
      ).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should create audit log with USER_PASSWORD_CHANGE_FORCED action", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        mustChangePassword: false,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockUpdatedUser = {
        ...mockUser,
        mustChangePassword: true,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockUpdatedUser as any,
      );
      vi.mocked(
        mockSessionDataService.invalidateAllUserSessions,
      ).mockResolvedValue(2);

      // Act
      await userService.forcePasswordChange(
        "user-123",
        "Security policy update",
        mockAuditContext,
      );

      // Assert
      expect(mockAuditLogService.createAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockAuditContext.userId,
          username: mockAuditContext.username,
          branchId: "branch-123",
          action: "USER_PASSWORD_CHANGE_FORCED",
          resource: "user",
          resourceId: "user-123",
          success: true,
          ipAddress: mockAuditContext.ipAddress,
          userAgent: null,
          errorMessage: null,
        }),
      );
    });

    it("should include reason in audit log details", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        mustChangePassword: false,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockUpdatedUser = {
        ...mockUser,
        mustChangePassword: true,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockUpdatedUser as any,
      );
      vi.mocked(
        mockSessionDataService.invalidateAllUserSessions,
      ).mockResolvedValue(2);

      const reason = "Security policy update";

      // Act
      await userService.forcePasswordChange(
        "user-123",
        reason,
        mockAuditContext,
      );

      // Assert
      const auditLogCall = vi.mocked(mockAuditLogService.createAuditLog).mock
        .calls[0]?.[0];
      const details = JSON.parse(auditLogCall?.details || "{}");

      expect(details.targetUser).toBe("testuser");
      expect(details.reason).toBe(reason);
    });

    it("should handle null reason in audit log", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        mustChangePassword: false,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockUpdatedUser = {
        ...mockUser,
        mustChangePassword: true,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockUpdatedUser as any,
      );
      vi.mocked(
        mockSessionDataService.invalidateAllUserSessions,
      ).mockResolvedValue(2);

      // Act
      await userService.forcePasswordChange("user-123", null, mockAuditContext);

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
        mustChangePassword: false,
        staff: null,
      };

      const mockUpdatedUser = {
        ...mockUser,
        mustChangePassword: true,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockUpdatedUser as any,
      );
      vi.mocked(
        mockSessionDataService.invalidateAllUserSessions,
      ).mockResolvedValue(2);

      // Act
      await userService.forcePasswordChange(
        "user-123",
        "Test reason",
        mockAuditContext,
      );

      // Assert
      expect(mockAuditLogService.createAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          branchId: null,
        }),
      );
    });
  });
});
