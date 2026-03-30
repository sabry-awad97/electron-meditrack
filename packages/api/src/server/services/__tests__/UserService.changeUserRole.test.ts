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
 * Unit tests for UserService changeUserRole functionality
 *
 * Tests cover:
 * - Successfully changes user role
 * - Cannot change own role (throws error)
 * - Cannot demote last admin (throws error)
 * - New role must exist (throws error)
 * - Creates audit log: USER_ROLE_CHANGED with old/new role details
 * - Updates user.roleId correctly
 */

describe("UserService - Change User Role", () => {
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
      countUsersByRole: vi.fn(),
    } as any;

    mockAuthService = {} as any;

    mockAuditLogService = {
      createAuditLog: vi.fn(),
    } as any;

    mockRoleService = {
      getRoleById: vi.fn(),
    } as any;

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

  describe("changeUserRole", () => {
    it("should successfully change user role", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        roleId: "cashier-role-id",
        isActive: true,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockCurrentRole = {
        id: "cashier-role-id",
        name: "CASHIER",
      };

      const mockNewRole = {
        id: "manager-role-id",
        name: "MANAGER",
      };

      const mockUpdatedUser = {
        ...mockUser,
        roleId: "manager-role-id",
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockRoleService.getRoleById)
        .mockResolvedValueOnce(mockNewRole as any) // For new role validation
        .mockResolvedValueOnce(mockCurrentRole as any); // For current role
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockUpdatedUser as any,
      );

      // Act
      const result = await userService.changeUserRole(
        "user-123",
        "manager-role-id",
        "Promotion",
        mockAuditContext,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.user.roleId).toBe("manager-role-id");
      expect(mockUserDataService.updateUser).toHaveBeenCalledWith("user-123", {
        username: null,
        roleId: "manager-role-id",
        isActive: null,
        mustChangePassword: null,
      });
    });

    it("should throw error when trying to change own role", async () => {
      // Arrange
      const selfChangeContext: ActionContext = {
        userId: "user-123",
        username: "testuser",
        ipAddress: "192.168.1.1",
      };

      const mockUser = {
        id: "user-123",
        username: "testuser",
        roleId: "cashier-role-id",
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );

      // Act & Assert
      await expect(
        userService.changeUserRole(
          "user-123",
          "manager-role-id",
          "Test reason",
          selfChangeContext,
        ),
      ).rejects.toThrow("Cannot change your own role");

      expect(mockRoleService.getRoleById).not.toHaveBeenCalled();
      expect(mockUserDataService.updateUser).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should throw error when new role does not exist", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        roleId: "cashier-role-id",
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockRoleService.getRoleById).mockResolvedValue(null);

      // Act & Assert
      await expect(
        userService.changeUserRole(
          "user-123",
          "nonexistent-role-id",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("New role does not exist");

      expect(mockUserDataService.updateUser).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should throw error when user does not exist", async () => {
      // Arrange
      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(null);

      // Act & Assert
      await expect(
        userService.changeUserRole(
          "nonexistent-user",
          "manager-role-id",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("User not found");

      expect(mockRoleService.getRoleById).not.toHaveBeenCalled();
      expect(mockUserDataService.updateUser).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should throw error when trying to demote last admin", async () => {
      // Arrange
      const mockAdminUser = {
        id: "admin-user-123",
        username: "adminuser",
        roleId: "admin-role-id",
        isActive: true,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockAdminRole = {
        id: "admin-role-id",
        name: "ADMIN",
      };

      const mockNewRole = {
        id: "manager-role-id",
        name: "MANAGER",
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockAdminUser as any,
      );
      vi.mocked(mockRoleService.getRoleById)
        .mockResolvedValueOnce(mockNewRole as any) // For new role validation
        .mockResolvedValueOnce(mockAdminRole as any); // For current role
      vi.mocked(mockUserDataService.countUsersByRole).mockResolvedValue(1); // Only 1 active admin

      // Act & Assert
      await expect(
        userService.changeUserRole(
          "admin-user-123",
          "manager-role-id",
          "Demotion",
          mockAuditContext,
        ),
      ).rejects.toThrow(
        "Cannot change role: This is the last active admin account",
      );

      expect(mockUserDataService.countUsersByRole).toHaveBeenCalledWith(
        "ADMIN",
        { isActive: true },
      );
      expect(mockUserDataService.updateUser).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should allow demoting admin when there are multiple active admins", async () => {
      // Arrange
      const mockAdminUser = {
        id: "admin-user-123",
        username: "adminuser",
        roleId: "admin-role-id",
        isActive: true,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockAdminRole = {
        id: "admin-role-id",
        name: "ADMIN",
      };

      const mockNewRole = {
        id: "manager-role-id",
        name: "MANAGER",
      };

      const mockUpdatedUser = {
        ...mockAdminUser,
        roleId: "manager-role-id",
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockAdminUser as any,
      );
      vi.mocked(mockRoleService.getRoleById)
        .mockResolvedValueOnce(mockNewRole as any) // For new role validation
        .mockResolvedValueOnce(mockAdminRole as any); // For current role
      vi.mocked(mockUserDataService.countUsersByRole).mockResolvedValue(3); // 3 active admins
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockUpdatedUser as any,
      );

      // Act
      const result = await userService.changeUserRole(
        "admin-user-123",
        "manager-role-id",
        "Demotion",
        mockAuditContext,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.user.roleId).toBe("manager-role-id");
      expect(mockUserDataService.updateUser).toHaveBeenCalled();
    });

    it("should create audit log with USER_ROLE_CHANGED action", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        roleId: "cashier-role-id",
        isActive: true,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockCurrentRole = {
        id: "cashier-role-id",
        name: "CASHIER",
      };

      const mockNewRole = {
        id: "manager-role-id",
        name: "MANAGER",
      };

      const mockUpdatedUser = {
        ...mockUser,
        roleId: "manager-role-id",
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockRoleService.getRoleById)
        .mockResolvedValueOnce(mockNewRole as any)
        .mockResolvedValueOnce(mockCurrentRole as any);
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockUpdatedUser as any,
      );

      // Act
      await userService.changeUserRole(
        "user-123",
        "manager-role-id",
        "Promotion",
        mockAuditContext,
      );

      // Assert
      expect(mockAuditLogService.createAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockAuditContext.userId,
          username: mockAuditContext.username,
          branchId: "branch-123",
          action: "USER_ROLE_CHANGED",
          resource: "user",
          resourceId: "user-123",
          success: true,
          ipAddress: mockAuditContext.ipAddress,
          userAgent: null,
          errorMessage: null,
        }),
      );
    });

    it("should include old/new role details in audit log", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        roleId: "cashier-role-id",
        isActive: true,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockCurrentRole = {
        id: "cashier-role-id",
        name: "CASHIER",
      };

      const mockNewRole = {
        id: "manager-role-id",
        name: "MANAGER",
      };

      const mockUpdatedUser = {
        ...mockUser,
        roleId: "manager-role-id",
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockRoleService.getRoleById)
        .mockResolvedValueOnce(mockNewRole as any)
        .mockResolvedValueOnce(mockCurrentRole as any);
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockUpdatedUser as any,
      );

      const reason = "Promotion to manager";

      // Act
      await userService.changeUserRole(
        "user-123",
        "manager-role-id",
        reason,
        mockAuditContext,
      );

      // Assert
      const auditLogCall = vi.mocked(mockAuditLogService.createAuditLog).mock
        .calls[0]?.[0];
      const details = JSON.parse(auditLogCall?.details || "{}");

      expect(details.targetUser).toBe("testuser");
      expect(details.oldRole).toBe("CASHIER");
      expect(details.oldRoleId).toBe("cashier-role-id");
      expect(details.newRole).toBe("MANAGER");
      expect(details.newRoleId).toBe("manager-role-id");
      expect(details.reason).toBe(reason);
    });

    it("should handle null reason in audit log", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        roleId: "cashier-role-id",
        isActive: true,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockCurrentRole = {
        id: "cashier-role-id",
        name: "CASHIER",
      };

      const mockNewRole = {
        id: "manager-role-id",
        name: "MANAGER",
      };

      const mockUpdatedUser = {
        ...mockUser,
        roleId: "manager-role-id",
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockRoleService.getRoleById)
        .mockResolvedValueOnce(mockNewRole as any)
        .mockResolvedValueOnce(mockCurrentRole as any);
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockUpdatedUser as any,
      );

      // Act
      await userService.changeUserRole(
        "user-123",
        "manager-role-id",
        null,
        mockAuditContext,
      );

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
        roleId: "cashier-role-id",
        isActive: true,
        staff: null,
      };

      const mockCurrentRole = {
        id: "cashier-role-id",
        name: "CASHIER",
      };

      const mockNewRole = {
        id: "manager-role-id",
        name: "MANAGER",
      };

      const mockUpdatedUser = {
        ...mockUser,
        roleId: "manager-role-id",
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockRoleService.getRoleById)
        .mockResolvedValueOnce(mockNewRole as any)
        .mockResolvedValueOnce(mockCurrentRole as any);
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockUpdatedUser as any,
      );

      // Act
      await userService.changeUserRole(
        "user-123",
        "manager-role-id",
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

    it("should not check admin count when changing non-admin role", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        roleId: "cashier-role-id",
        isActive: true,
        staff: {
          branchId: "branch-123",
        },
      };

      const mockCurrentRole = {
        id: "cashier-role-id",
        name: "CASHIER",
      };

      const mockNewRole = {
        id: "manager-role-id",
        name: "MANAGER",
      };

      const mockUpdatedUser = {
        ...mockUser,
        roleId: "manager-role-id",
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockRoleService.getRoleById)
        .mockResolvedValueOnce(mockNewRole as any)
        .mockResolvedValueOnce(mockCurrentRole as any);
      vi.mocked(mockUserDataService.updateUser).mockResolvedValue(
        mockUpdatedUser as any,
      );

      // Act
      await userService.changeUserRole(
        "user-123",
        "manager-role-id",
        "Promotion",
        mockAuditContext,
      );

      // Assert
      expect(mockUserDataService.countUsersByRole).not.toHaveBeenCalled();
    });
  });
});
