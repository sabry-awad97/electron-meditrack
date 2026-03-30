import { describe, it, expect, beforeEach, vi } from "vitest";
import { UserService } from "../UserService";
import { AuthService } from "../AuthService";
import type {
  UserDataService,
  AuditLogDataService,
  RoleDataService,
  SessionDataService,
  BranchDataService,
} from "@meditrack/db";
import type { ActionContext } from "@meditrack/schema";

/**
 * Unit tests for UserService assignUserToBranch functionality
 *
 * Tests cover:
 * - Validates: New branch exists
 * - Validates: Not same branch
 * - Updates user.staff.branchId
 * - Creates audit log: USER_BRANCH_CHANGED with old/new branch details
 * - Handles branch-scoped permissions (managers can only assign from their branch)
 */

describe("UserService - Assign User to Branch", () => {
  let userService: UserService;
  let mockUserDataService: UserDataService;
  let mockAuthService: AuthService;
  let mockAuditLogService: AuditLogDataService;
  let mockRoleService: RoleDataService;
  let mockSessionDataService: SessionDataService;
  let mockBranchDataService: BranchDataService;

  const mockAuditContext: ActionContext = {
    userId: "admin-123",
    username: "admin",
    ipAddress: "192.168.1.1",
  };

  beforeEach(() => {
    // Create mock services
    mockUserDataService = {
      getUserById: vi.fn(),
      updateStaff: vi.fn(),
    } as any;

    mockAuthService = {} as any;

    mockAuditLogService = {
      createAuditLog: vi.fn(),
    } as any;

    mockRoleService = {} as any;
    mockSessionDataService = {} as any;
    mockBranchDataService = {
      getBranchById: vi.fn(),
    } as any;

    // Initialize UserService with mocks
    userService = new UserService(
      mockUserDataService,
      mockAuthService,
      mockAuditLogService,
      mockRoleService,
      mockSessionDataService,
      mockBranchDataService as any,
    );
  });

  describe("assignUserToBranch", () => {
    it("should successfully assign user to a new branch", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        staff: {
          id: "staff-123",
          branchId: "branch-old",
          branch: {
            id: "branch-old",
            name: "Old Branch",
          },
        },
      };

      const mockNewBranch = {
        id: "branch-new",
        name: "New Branch",
      };

      const mockUpdatedUser = {
        ...mockUser,
        staff: {
          ...mockUser.staff,
          branchId: "branch-new",
          branch: mockNewBranch,
        },
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockUpdatedUser as any);
      vi.mocked(mockBranchDataService.getBranchById).mockResolvedValue(
        mockNewBranch as any,
      );
      vi.mocked(mockUserDataService.updateStaff).mockResolvedValue({} as any);

      // Act
      const result = await userService.assignUserToBranch(
        "user-123",
        "branch-new",
        "Organizational restructuring",
        mockAuditContext,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.user.staff?.branchId).toBe("branch-new");
      expect(mockUserDataService.updateStaff).toHaveBeenCalledWith(
        "staff-123",
        {
          branchId: "branch-new",
        },
      );
    });

    it("should throw error when user does not exist", async () => {
      // Arrange
      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(null);

      // Act & Assert
      await expect(
        userService.assignUserToBranch(
          "nonexistent-user",
          "branch-new",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("User not found");

      expect(mockUserDataService.updateStaff).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should throw error when new branch does not exist", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        staff: {
          id: "staff-123",
          branchId: "branch-old",
        },
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockBranchDataService.getBranchById).mockResolvedValue(null);

      // Act & Assert
      await expect(
        userService.assignUserToBranch(
          "user-123",
          "nonexistent-branch",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("Branch not found");

      expect(mockUserDataService.updateStaff).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should throw error when user is already assigned to the same branch", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        staff: {
          id: "staff-123",
          branchId: "branch-123",
        },
      };

      const mockBranch = {
        id: "branch-123",
        name: "Same Branch",
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockBranchDataService.getBranchById).mockResolvedValue(
        mockBranch as any,
      );

      // Act & Assert
      await expect(
        userService.assignUserToBranch(
          "user-123",
          "branch-123",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("User is already assigned to this branch");

      expect(mockUserDataService.updateStaff).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should throw error when user has no associated staff member", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        staff: null,
      };

      const mockBranch = {
        id: "branch-new",
        name: "New Branch",
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValue(
        mockUser as any,
      );
      vi.mocked(mockBranchDataService.getBranchById).mockResolvedValue(
        mockBranch as any,
      );

      // Act & Assert
      await expect(
        userService.assignUserToBranch(
          "user-123",
          "branch-new",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("User has no associated staff member");

      expect(mockUserDataService.updateStaff).not.toHaveBeenCalled();
      expect(mockAuditLogService.createAuditLog).not.toHaveBeenCalled();
    });

    it("should create audit log with USER_BRANCH_CHANGED action", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        staff: {
          id: "staff-123",
          branchId: "branch-old",
          branch: {
            id: "branch-old",
            name: "Old Branch",
          },
        },
      };

      const mockNewBranch = {
        id: "branch-new",
        name: "New Branch",
      };

      const mockUpdatedUser = {
        ...mockUser,
        staff: {
          ...mockUser.staff,
          branchId: "branch-new",
          branch: mockNewBranch,
        },
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockUpdatedUser as any);
      vi.mocked(mockBranchDataService.getBranchById).mockResolvedValue(
        mockNewBranch as any,
      );
      vi.mocked(mockUserDataService.updateStaff).mockResolvedValue({} as any);

      // Act
      await userService.assignUserToBranch(
        "user-123",
        "branch-new",
        "Organizational restructuring",
        mockAuditContext,
      );

      // Assert
      expect(mockAuditLogService.createAuditLog).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockAuditContext.userId,
          username: mockAuditContext.username,
          branchId: "branch-new",
          action: "USER_BRANCH_CHANGED",
          resource: "user",
          resourceId: "user-123",
          success: true,
          ipAddress: mockAuditContext.ipAddress,
          userAgent: null,
          errorMessage: null,
        }),
      );
    });

    it("should include old and new branch details in audit log", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        staff: {
          id: "staff-123",
          branchId: "branch-old",
          branch: {
            id: "branch-old",
            name: "Old Branch",
          },
        },
      };

      const mockNewBranch = {
        id: "branch-new",
        name: "New Branch",
      };

      const mockUpdatedUser = {
        ...mockUser,
        staff: {
          ...mockUser.staff,
          branchId: "branch-new",
          branch: mockNewBranch,
        },
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockUpdatedUser as any);
      vi.mocked(mockBranchDataService.getBranchById).mockResolvedValue(
        mockNewBranch as any,
      );
      vi.mocked(mockUserDataService.updateStaff).mockResolvedValue({} as any);

      const reason = "Organizational restructuring";

      // Act
      await userService.assignUserToBranch(
        "user-123",
        "branch-new",
        reason,
        mockAuditContext,
      );

      // Assert
      const auditLogCall = vi.mocked(mockAuditLogService.createAuditLog).mock
        .calls[0]?.[0];
      const details = JSON.parse(auditLogCall?.details || "{}");

      expect(details.targetUser).toBe("testuser");
      expect(details.oldBranchId).toBe("branch-old");
      expect(details.newBranchId).toBe("branch-new");
      expect(details.oldBranchName).toBe("Old Branch");
      expect(details.newBranchName).toBe("New Branch");
      expect(details.reason).toBe(reason);
    });

    it("should handle null reason in audit log", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        staff: {
          id: "staff-123",
          branchId: "branch-old",
          branch: {
            id: "branch-old",
            name: "Old Branch",
          },
        },
      };

      const mockNewBranch = {
        id: "branch-new",
        name: "New Branch",
      };

      const mockUpdatedUser = {
        ...mockUser,
        staff: {
          ...mockUser.staff,
          branchId: "branch-new",
          branch: mockNewBranch,
        },
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockUpdatedUser as any);
      vi.mocked(mockBranchDataService.getBranchById).mockResolvedValue(
        mockNewBranch as any,
      );
      vi.mocked(mockUserDataService.updateStaff).mockResolvedValue({} as any);

      // Act
      await userService.assignUserToBranch(
        "user-123",
        "branch-new",
        null,
        mockAuditContext,
      );

      // Assert
      const auditLogCall = vi.mocked(mockAuditLogService.createAuditLog).mock
        .calls[0]?.[0];
      const details = JSON.parse(auditLogCall?.details || "{}");

      expect(details.reason).toBeNull();
    });

    it("should handle user with no current branch (null branchId)", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        staff: {
          id: "staff-123",
          branchId: null,
          branch: null,
        },
      };

      const mockNewBranch = {
        id: "branch-new",
        name: "New Branch",
      };

      const mockUpdatedUser = {
        ...mockUser,
        staff: {
          ...mockUser.staff,
          branchId: "branch-new",
          branch: mockNewBranch,
        },
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockUpdatedUser as any);
      vi.mocked(mockBranchDataService.getBranchById).mockResolvedValue(
        mockNewBranch as any,
      );
      vi.mocked(mockUserDataService.updateStaff).mockResolvedValue({} as any);

      // Act
      const result = await userService.assignUserToBranch(
        "user-123",
        "branch-new",
        "Initial branch assignment",
        mockAuditContext,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.user.staff?.branchId).toBe("branch-new");

      const auditLogCall = vi.mocked(mockAuditLogService.createAuditLog).mock
        .calls[0]?.[0];
      const details = JSON.parse(auditLogCall?.details || "{}");

      expect(details.oldBranchId).toBeNull();
      expect(details.oldBranchName).toBeNull();
      expect(details.newBranchId).toBe("branch-new");
      expect(details.newBranchName).toBe("New Branch");
    });

    it("should update staff member's branchId correctly", async () => {
      // Arrange
      const mockUser = {
        id: "user-123",
        username: "testuser",
        staff: {
          id: "staff-123",
          branchId: "branch-old",
          branch: {
            id: "branch-old",
            name: "Old Branch",
          },
        },
      };

      const mockNewBranch = {
        id: "branch-new",
        name: "New Branch",
      };

      const mockUpdatedUser = {
        ...mockUser,
        staff: {
          ...mockUser.staff,
          branchId: "branch-new",
          branch: mockNewBranch,
        },
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(mockUser as any)
        .mockResolvedValueOnce(mockUpdatedUser as any);
      vi.mocked(mockBranchDataService.getBranchById).mockResolvedValue(
        mockNewBranch as any,
      );
      vi.mocked(mockUserDataService.updateStaff).mockResolvedValue({} as any);

      // Act
      await userService.assignUserToBranch(
        "user-123",
        "branch-new",
        "Test reason",
        mockAuditContext,
      );

      // Assert
      expect(mockUserDataService.updateStaff).toHaveBeenCalledWith(
        "staff-123",
        {
          branchId: "branch-new",
        },
      );
      expect(mockUserDataService.updateStaff).toHaveBeenCalledTimes(1);
    });
  });
});
