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
 * Unit tests for UserService archiveUser functionality
 *
 * Tests cover:
 * - Sets user.isActive = false
 * - Creates audit log: USER_ARCHIVED
 * - Validates user exists
 * - Handles optional reason parameter
 */

describe("UserService - Archive User", () => {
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

  describe("archiveUser", () => {
    it("should successfully archive an active user", async () => {
      // Arrange
      const mockActiveUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockArchivedUser = {
        ...mockActiveUser,
        isActive: false,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockActiveUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockArchivedUser as any,
      );

      // Act
      const result = await userService.archiveUser(
        "user-123",
        "User requested deactivation",
        mockAuditContext,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.user.isActive).toBe(false);
      expect(mockUserDataService.updateUser).toHaveBeenCalledWith("user-123", {
        username: null,
        roleId: null,
        isActive: false,
        mustChangePassword: null,
      });
    });

    it("should throw error when user does not exist", async () => {
      // Arrange
      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(null);

      // Act & Assert
      await expect(
        userService.archiveUser(
          "nonexistent-user",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("User not found");

      expect(mockUserDataService.updateUser).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should create audit log with USER_ARCHIVED action", async () => {
      // Arrange
      const mockActiveUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockArchivedUser = {
        ...mockActiveUser,
        isActive: false,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockActiveUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockArchivedUser as any,
      );

      // Act
      await userService.archiveUser(
        "user-123",
        "User requested deactivation",
        mockAuditContext,
      );

      // Assert
      expect(mockAuditLogService.createAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockAuditContext.userId,
          username: mockAuditContext.username,
          branchId: "branch-123",
          action: "USER_ARCHIVED",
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
      const mockActiveUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockArchivedUser = {
        ...mockActiveUser,
        isActive: false,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockActiveUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockArchivedUser as any,
      );

      const reason = "User requested deactivation";

      // Act
      await userService.archiveUser("user-123", reason, mockAuditContext);

      // Assert
      const auditLogCall = vi.mocked(mockAuditLogService.createAuditLog).mock
        .calls[0]?.[0];
      const details = JSON.parse(auditLogCall?.details || "{}");

      expect(details.targetUser).toBe("testuser");
      expect(details.reason).toBe(reason);
    });

    it("should handle null reason in audit log", async () => {
      // Arrange
      const mockActiveUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockArchivedUser = {
        ...mockActiveUser,
        isActive: false,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockActiveUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockArchivedUser as any,
      );

      // Act
      await userService.archiveUser("user-123", null, mockAuditContext);

      // Assert
      const auditLogCall = vi.mocked(mockAuditLogService.createAuditLog).mock
        .calls[0]?.[0];
      const details = JSON.parse(auditLogCall?.details || "{}");

      expect(details.reason).toBeNull();
    });

    it("should handle user without staff/branchId", async () => {
      // Arrange
      const mockActiveUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        staff: null,
      };

      const mockArchivedUser = {
        ...mockActiveUser,
        isActive: false,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockActiveUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockArchivedUser as any,
      );

      // Act
      await userService.archiveUser(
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

    it("should work for toggle use case - archive then restore", async () => {
      // Arrange
      const mockActiveUser = {
        id: "user-123",
        username: "testuser",
        isActive: true,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockArchivedUser = {
        ...mockActiveUser,
        isActive: false,
      };

      const mockRestoredUser = {
        ...mockActiveUser,
        isActive: true,
      };

      // First call - archive
      vi.mocked(mockUserDataService.getUserById).mockResolvedValueOnce(
        mockActiveUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValueOnce(
        mockArchivedUser as any,
      );

      // Second call - restore
      vi.mocked(mockUserDataService.getUserById).mockResolvedValueOnce(
        mockArchivedUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValueOnce(
        mockRestoredUser as any,
      );

      // Act - Archive
      const archiveResult = await userService.archiveUser(
        "user-123",
        "Toggle off",
        mockAuditContext,
      );

      // Assert - Archive
      expect(archiveResult.success).toBe(true);
      expect(archiveResult.user.isActive).toBe(false);

      // Act - Restore
      const restoreResult = await userService.restoreUser(
        "user-123",
        "Toggle on",
        mockAuditContext,
      );

      // Assert - Restore
      expect(restoreResult.success).toBe(true);
      expect(restoreResult.user.isActive).toBe(true);

      // Verify both audit logs were created
      expect(mockAuditLogService.createAuditLog).toHaveBeenCalledTimes(2);
      expect(mockAuditLogService.createAuditLog).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          action: "USER_ARCHIVED",
        }),
      );
      expect(mockAuditLogService.createAuditLog).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          action: "USER_RESTORED",
        }),
      );
    });
  });
});
