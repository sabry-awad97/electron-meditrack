import { describe, it, expect, beforeEach, vi } from "vitest";
import { SaleService } from "../SaleService";
import type {
  HeldTransactionDataService,
  AuditLogDataService,
  UserDataService,
} from "@meditrack/db";
import type { ActionContext } from "@meditrack/schema";

/**
 * Unit tests for SaleService transferOwnership functionality
 *
 * Tests cover:
 * - Validates all transactions must be HELD status
 * - Validates all transactions belong to fromUserId
 * - Validates target user exists and is active
 * - Validates cannot transfer to same user
 * - Updates cashierId for all transactions
 * - Creates audit log for EACH transaction: TRANSACTION_OWNERSHIP_TRANSFERRED
 */

describe("SaleService - Transfer Ownership", () => {
  let saleService: SaleService;
  let mockHeldTransactionDataService: HeldTransactionDataService;
  let mockUserDataService: UserDataService;
  let mockAuditLogDataService: AuditLogDataService;

  const mockAuditContext: ActionContext = {
    userId: "admin-123",
    username: "admin",
    ipAddress: "192.168.1.1",
  };

  beforeEach(() => {
    // Create mock services
    mockHeldTransactionDataService = {
      getHeldTransactionById: vi.fn(),
      updateHeldTransaction: vi.fn(),
    } as any;

    mockUserDataService = {
      getUserById: vi.fn(),
    } as any;

    mockAuditLogDataService = {
      createAuditLog: vi.fn(),
    } as any;

    // Initialize SaleService with mocks
    saleService = new SaleService(
      mockHeldTransactionDataService,
      mockUserDataService,
      mockAuditLogDataService,
    );
  });

  describe("transferOwnership", () => {
    it("should successfully transfer ownership of held transactions", async () => {
      // Arrange
      const fromUser = {
        id: "user-from-123",
        username: "fromuser",
        isActive: true,
      };

      const toUser = {
        id: "user-to-456",
        username: "touser",
        isActive: true,
      };

      const transaction1 = {
        id: "txn-1",
        holdNumber: "HOLD-BR-20260320-001",
        cashierId: "user-from-123",
        status: "HELD",
        branchId: "branch-123",
      };

      const transaction2 = {
        id: "txn-2",
        holdNumber: "HOLD-BR-20260320-002",
        cashierId: "user-from-123",
        status: "HELD",
        branchId: "branch-123",
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(toUser as any)
        .mockResolvedValueOnce(fromUser as any);

      vi.mocked(mockHeldTransactionDataService.getHeldTransactionById)
        .mockResolvedValueOnce(transaction1 as any)
        .mockResolvedValueOnce(transaction2 as any);

      // Act
      const result = await saleService.transferOwnership(
        ["txn-1", "txn-2"],
        "user-from-123",
        "user-to-456",
        "Reassignment due to shift change",
        mockAuditContext,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.count).toBe(2);
      expect(
        mockHeldTransactionDataService.updateHeldTransaction,
      ).toHaveBeenCalledTimes(2);
      expect(
        mockHeldTransactionDataService.updateHeldTransaction,
      ).toHaveBeenCalledWith("txn-1", { cashierId: "user-to-456" });
      expect(
        mockHeldTransactionDataService.updateHeldTransaction,
      ).toHaveBeenCalledWith("txn-2", { cashierId: "user-to-456" });
    });

    it("should throw error when transferring to same user", async () => {
      // Act & Assert
      await expect(
        saleService.transferOwnership(
          ["txn-1"],
          "user-123",
          "user-123",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("Cannot transfer transactions to the same user");

      expect(mockUserDataService.getUserById).not.toHaveBeenCalled();
      expect(
        mockHeldTransactionDataService.getHeldTransactionById,
      ).not.toHaveBeenCalled();
    });

    it("should throw error when target user does not exist", async () => {
      // Arrange
      vi.mocked(mockUserDataService.getUserById).mockResolvedValueOnce(null);

      // Act & Assert
      await expect(
        saleService.transferOwnership(
          ["txn-1"],
          "user-from-123",
          "nonexistent-user",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("Target user not found");

      expect(
        mockHeldTransactionDataService.getHeldTransactionById,
      ).not.toHaveBeenCalled();
    });

    it("should throw error when target user is not active", async () => {
      // Arrange
      const inactiveUser = {
        id: "user-to-456",
        username: "inactiveuser",
        isActive: false,
      };

      vi.mocked(mockUserDataService.getUserById).mockResolvedValueOnce(
        inactiveUser as any,
      );

      // Act & Assert
      await expect(
        saleService.transferOwnership(
          ["txn-1"],
          "user-from-123",
          "user-to-456",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("Target user is not active");

      expect(
        mockHeldTransactionDataService.getHeldTransactionById,
      ).not.toHaveBeenCalled();
    });

    it("should throw error when source user does not exist", async () => {
      // Arrange
      const toUser = {
        id: "user-to-456",
        username: "touser",
        isActive: true,
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(toUser as any)
        .mockResolvedValueOnce(null);

      // Act & Assert
      await expect(
        saleService.transferOwnership(
          ["txn-1"],
          "nonexistent-user",
          "user-to-456",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("Source user not found");

      expect(
        mockHeldTransactionDataService.getHeldTransactionById,
      ).not.toHaveBeenCalled();
    });

    it("should throw error when transaction does not exist", async () => {
      // Arrange
      const fromUser = {
        id: "user-from-123",
        username: "fromuser",
        isActive: true,
      };

      const toUser = {
        id: "user-to-456",
        username: "touser",
        isActive: true,
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(toUser as any)
        .mockResolvedValueOnce(fromUser as any);

      vi.mocked(
        mockHeldTransactionDataService.getHeldTransactionById,
      ).mockResolvedValueOnce(null);

      // Act & Assert
      await expect(
        saleService.transferOwnership(
          ["nonexistent-txn"],
          "user-from-123",
          "user-to-456",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("Transactions not found: nonexistent-txn");

      expect(
        mockHeldTransactionDataService.updateHeldTransaction,
      ).not.toHaveBeenCalled();
    });

    it("should throw error when transaction is not HELD status", async () => {
      // Arrange
      const fromUser = {
        id: "user-from-123",
        username: "fromuser",
        isActive: true,
      };

      const toUser = {
        id: "user-to-456",
        username: "touser",
        isActive: true,
      };

      const resumedTransaction = {
        id: "txn-1",
        holdNumber: "HOLD-BR-20260320-001",
        cashierId: "user-from-123",
        status: "RESUMED",
        branchId: "branch-123",
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(toUser as any)
        .mockResolvedValueOnce(fromUser as any);

      vi.mocked(
        mockHeldTransactionDataService.getHeldTransactionById,
      ).mockResolvedValueOnce(resumedTransaction as any);

      // Act & Assert
      await expect(
        saleService.transferOwnership(
          ["txn-1"],
          "user-from-123",
          "user-to-456",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("All transactions must be HELD status");

      expect(
        mockHeldTransactionDataService.updateHeldTransaction,
      ).not.toHaveBeenCalled();
    });

    it("should throw error when transaction does not belong to fromUserId", async () => {
      // Arrange
      const fromUser = {
        id: "user-from-123",
        username: "fromuser",
        isActive: true,
      };

      const toUser = {
        id: "user-to-456",
        username: "touser",
        isActive: true,
      };

      const transaction = {
        id: "txn-1",
        holdNumber: "HOLD-BR-20260320-001",
        cashierId: "different-user-789",
        status: "HELD",
        branchId: "branch-123",
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(toUser as any)
        .mockResolvedValueOnce(fromUser as any);

      vi.mocked(
        mockHeldTransactionDataService.getHeldTransactionById,
      ).mockResolvedValueOnce(transaction as any);

      // Act & Assert
      await expect(
        saleService.transferOwnership(
          ["txn-1"],
          "user-from-123",
          "user-to-456",
          "Test reason",
          mockAuditContext,
        ),
      ).rejects.toThrow("All transactions must belong to the source user");

      expect(
        mockHeldTransactionDataService.updateHeldTransaction,
      ).not.toHaveBeenCalled();
    });

    it("should create audit log for EACH transaction with TRANSACTION_OWNERSHIP_TRANSFERRED action", async () => {
      // Arrange
      const fromUser = {
        id: "user-from-123",
        username: "fromuser",
        isActive: true,
      };

      const toUser = {
        id: "user-to-456",
        username: "touser",
        isActive: true,
      };

      const transaction1 = {
        id: "txn-1",
        holdNumber: "HOLD-BR-20260320-001",
        cashierId: "user-from-123",
        status: "HELD",
        branchId: "branch-123",
      };

      const transaction2 = {
        id: "txn-2",
        holdNumber: "HOLD-BR-20260320-002",
        cashierId: "user-from-123",
        status: "HELD",
        branchId: "branch-456",
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(toUser as any)
        .mockResolvedValueOnce(fromUser as any);

      vi.mocked(mockHeldTransactionDataService.getHeldTransactionById)
        .mockResolvedValueOnce(transaction1 as any)
        .mockResolvedValueOnce(transaction2 as any);

      // Act
      await saleService.transferOwnership(
        ["txn-1", "txn-2"],
        "user-from-123",
        "user-to-456",
        "Reassignment due to shift change",
        mockAuditContext,
      );

      // Assert - Should create 2 audit logs (one for each transaction)
      expect(mockAuditLogDataService.createAuditLog).toHaveBeenCalledTimes(2);

      // First transaction audit log
      expect(mockAuditLogDataService.createAuditLog).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          userId: mockAuditContext.userId,
          username: mockAuditContext.username,
          branchId: "branch-123",
          action: "TRANSACTION_OWNERSHIP_TRANSFERRED",
          resource: "held_transaction",
          resourceId: "txn-1",
          success: true,
          ipAddress: mockAuditContext.ipAddress,
          userAgent: null,
          errorMessage: null,
        }),
      );

      // Second transaction audit log
      expect(mockAuditLogDataService.createAuditLog).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          userId: mockAuditContext.userId,
          username: mockAuditContext.username,
          branchId: "branch-456",
          action: "TRANSACTION_OWNERSHIP_TRANSFERRED",
          resource: "held_transaction",
          resourceId: "txn-2",
          success: true,
          ipAddress: mockAuditContext.ipAddress,
          userAgent: null,
          errorMessage: null,
        }),
      );
    });

    it("should include transfer details in audit log", async () => {
      // Arrange
      const fromUser = {
        id: "user-from-123",
        username: "fromuser",
        isActive: true,
      };

      const toUser = {
        id: "user-to-456",
        username: "touser",
        isActive: true,
      };

      const transaction = {
        id: "txn-1",
        holdNumber: "HOLD-BR-20260320-001",
        cashierId: "user-from-123",
        status: "HELD",
        branchId: "branch-123",
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(toUser as any)
        .mockResolvedValueOnce(fromUser as any);

      vi.mocked(
        mockHeldTransactionDataService.getHeldTransactionById,
      ).mockResolvedValueOnce(transaction as any);

      const reason = "Reassignment due to shift change";

      // Act
      await saleService.transferOwnership(
        ["txn-1"],
        "user-from-123",
        "user-to-456",
        reason,
        mockAuditContext,
      );

      // Assert
      const auditLogCall = vi.mocked(mockAuditLogDataService.createAuditLog)
        .mock.calls[0]?.[0];
      const details = JSON.parse(auditLogCall?.details || "{}");

      expect(details.holdNumber).toBe("HOLD-BR-20260320-001");
      expect(details.fromUserId).toBe("user-from-123");
      expect(details.fromUsername).toBe("fromuser");
      expect(details.toUserId).toBe("user-to-456");
      expect(details.toUsername).toBe("touser");
      expect(details.reason).toBe(reason);
    });

    it("should handle null reason in audit log", async () => {
      // Arrange
      const fromUser = {
        id: "user-from-123",
        username: "fromuser",
        isActive: true,
      };

      const toUser = {
        id: "user-to-456",
        username: "touser",
        isActive: true,
      };

      const transaction = {
        id: "txn-1",
        holdNumber: "HOLD-BR-20260320-001",
        cashierId: "user-from-123",
        status: "HELD",
        branchId: "branch-123",
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(toUser as any)
        .mockResolvedValueOnce(fromUser as any);

      vi.mocked(
        mockHeldTransactionDataService.getHeldTransactionById,
      ).mockResolvedValueOnce(transaction as any);

      // Act
      await saleService.transferOwnership(
        ["txn-1"],
        "user-from-123",
        "user-to-456",
        null,
        mockAuditContext,
      );

      // Assert
      const auditLogCall = vi.mocked(mockAuditLogDataService.createAuditLog)
        .mock.calls[0]?.[0];
      const details = JSON.parse(auditLogCall?.details || "{}");

      expect(details.reason).toBeNull();
    });

    it("should handle multiple transactions with mixed branches", async () => {
      // Arrange
      const fromUser = {
        id: "user-from-123",
        username: "fromuser",
        isActive: true,
      };

      const toUser = {
        id: "user-to-456",
        username: "touser",
        isActive: true,
      };

      const transaction1 = {
        id: "txn-1",
        holdNumber: "HOLD-BR1-20260320-001",
        cashierId: "user-from-123",
        status: "HELD",
        branchId: "branch-123",
      };

      const transaction2 = {
        id: "txn-2",
        holdNumber: "HOLD-BR2-20260320-002",
        cashierId: "user-from-123",
        status: "HELD",
        branchId: "branch-456",
      };

      const transaction3 = {
        id: "txn-3",
        holdNumber: "HOLD-BR1-20260320-003",
        cashierId: "user-from-123",
        status: "HELD",
        branchId: "branch-123",
      };

      vi.mocked(mockUserDataService.getUserById)
        .mockResolvedValueOnce(toUser as any)
        .mockResolvedValueOnce(fromUser as any);

      vi.mocked(mockHeldTransactionDataService.getHeldTransactionById)
        .mockResolvedValueOnce(transaction1 as any)
        .mockResolvedValueOnce(transaction2 as any)
        .mockResolvedValueOnce(transaction3 as any);

      // Act
      const result = await saleService.transferOwnership(
        ["txn-1", "txn-2", "txn-3"],
        "user-from-123",
        "user-to-456",
        "Bulk transfer",
        mockAuditContext,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.count).toBe(3);
      expect(
        mockHeldTransactionDataService.updateHeldTransaction,
      ).toHaveBeenCalledTimes(3);
      expect(mockAuditLogDataService.createAuditLog).toHaveBeenCalledTimes(3);

      // Verify each audit log has correct branchId
      const auditCalls = vi.mocked(mockAuditLogDataService.createAuditLog).mock
        .calls;
      expect(auditCalls[0]?.[0].branchId).toBe("branch-123");
      expect(auditCalls[1]?.[0].branchId).toBe("branch-456");
      expect(auditCalls[2]?.[0].branchId).toBe("branch-123");
    });
  });
});
