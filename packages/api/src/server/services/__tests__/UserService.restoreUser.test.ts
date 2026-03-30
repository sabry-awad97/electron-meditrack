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
 * Unit tests for UserService restoreUser functionality
 *
 * Tests cover:
 * - Validation: User must be archived (isActive=false)
 * - Sets user.isActive = true
 * - Creates audit log: USER_RESTORED
 * - Cannot restore active user
 */

describe("UserService - Restore User", () => {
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

  describe("restoreUser", () => {
    it("should successfully restore an archived user", async () => {
      // Arrange
      const mockArchivedUser = {
        id: "user-123",
        username: "testuser",
        isActive: false,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockRestoredUser = {
        ...mockArchivedUser,
        isActive: true,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockArchivedUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockRestoredUser as any,
      );

      // Act
      const result = await userService.restoreUser(
        "user-123",
        "User requested reactivation",
        mockAuditContext,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.user.isActive).toBe(true);
      expect(mockUserDataService.updateUser).toHaveBeenCalledWith("user-123", {
        username: null,
        roleId: null,
        isActive: true,
        mustChangePassword: null,
      });
    });

    it("should throw error when user does not exist", async () => {
      // Arrange
      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(null);

      // Act & Assert
      await expect(
        userService.restoreUser(
          "nonexistent-user",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("User not found");

      expect(mockUserDataService.updateUser).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should throw error when trying to restore an active user", async () => {
      // Arrange
      const mockActiveUser = {
        id: "user-123",
        username: "activeuser",
        isActive: true,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockActiveUser as any,
      );

      // Act & Assert
      await expect(
        userService.restoreUser("user-123", "Test reason", mockAuditContext),
      ).rejects.toThrow("Cannot restore user: User is already active");

      expect(mockUserDataService.updateUser).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should create audit log with USER_RESTORED action", async () => {
      // Arrange
      const mockArchivedUser = {
        id: "user-123",
        username: "testuser",
        isActive: false,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockRestoredUser = {
        ...mockArchivedUser,
        isActive: true,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockArchivedUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockRestoredUser as any,
      );

      // Act
      await userService.restoreUser(
        "user-123",
        "User requested reactivation",
        mockAuditContext,
      );

      // Assert
      expect(mockAuditLogService.createAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockAuditContext.userId,
          username: mockAuditContext.username,
          branchId: "branch-123",
          action: "USER_RESTORED",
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
      const mockArchivedUser = {
        id: "user-123",
        username: "testuser",
        isActive: false,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockRestoredUser = {
        ...mockArchivedUser,
        isActive: true,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockArchivedUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockRestoredUser as any,
      );

      const reason = "User requested reactivation";

      // Act
      await userService.restoreUser("user-123", reason, mockAuditContext);

      // Assert
      const auditLogCall = vi.mocked(mockAuditLogService.createAuditLog).mock
        .calls[0]?.[0];
      const details = JSON.parse(auditLogCall?.details || "{}");

      expect(details.targetUser).toBe("testuser");
      expect(details.reason).toBe(reason);
    });

    it("should handle null reason in audit log", async () => {
      // Arrange
      const mockArchivedUser = {
        id: "user-123",
        username: "testuser",
        isActive: false,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockRestoredUser = {
        ...mockArchivedUser,
        isActive: true,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockArchivedUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockRestoredUser as any,
      );

      // Act
      await userService.restoreUser("user-123", null, mockAuditContext);

      // Assert
      const auditLogCall = vi.mocked(mockAuditLogService.createAuditLog).mock
        .calls[0]?.[0];
      const details = JSON.parse(auditLogCall?.details || "{}");

      expect(details.reason).toBeNull();
    });

    it("should handle user without staff/branchId", async () => {
      // Arrange
      const mockArchivedUser = {
        id: "user-123",
        username: "testuser",
        isActive: false,
        staff: null,
      };

      const mockRestoredUser = {
        ...mockArchivedUser,
        isActive: true,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockArchivedUser as any,
      );
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockRestoredUser as any,
      );

      // Act
      await userService.restoreUser(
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
