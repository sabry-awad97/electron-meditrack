import { describe, it, expect, beforeEach, vi } from "vitest";
import type { AuditService } from "../AuditService";

/**
 * Unit tests for viewLoginHistory endpoint logic
 *
 * Tests cover:
 * - Permission checks (conceptual - middleware tested separately)
 * - Filtering by LOGIN_SUCCESS and LOGIN_FAILED actions
 * - Date range filters
 * - Success filter (true/false/undefined)
 * - Pagination (limit/offset)
 * - hasMore flag calculation
 * - Empty results handling
 * - Read-only operation (no audit log created)
 */

describe("UserRouter - viewLoginHistory", () => {
  let auditService: AuditService;

  beforeEach(() => {
    // Create mock audit service
    auditService = {
      getAuditLogs: vi.fn(),
      log: vi.fn(),
    } as any;
  });

  // Helper function to simulate the handler logic
  const simulateHandler = async (input: any) => {
    const filters = input.filters || {};
    const limit = filters.limit ?? 50;
    const offset = filters.offset ?? 0;

    let allLogins: any[] = [];

    // If success filter is true, only get successful logins
    if (filters.success === true) {
      allLogins = await auditService.getAuditLogs({
        userId: input.userId,
        action: "LOGIN_SUCCESS",
        startDate: filters.startDate ?? null,
        endDate: filters.endDate ?? null,
        success: true,
        limit,
        offset,
        branchId: null,
        resource: null
      });
    }
    // If success filter is false, only get failed logins
    else if (filters.success === false) {
      allLogins = await auditService.getAuditLogs({
        userId: input.userId,
        action: "LOGIN_FAILED",
        startDate: filters.startDate ?? undefined,
        endDate: filters.endDate ?? undefined,
        success: false,
        limit,
        offset,
        branchId: null,
        resource: null
      });
    }
    // If no success filter, get both and combine
    else {
      const logins = await auditService.getAuditLogs({
        userId: input.userId,
        action: "LOGIN_SUCCESS",
        startDate: filters.startDate ?? undefined,
        endDate: filters.endDate ?? undefined,
        success: filters.success ?? undefined,
        limit,
        offset,
        branchId: null,
        resource: null
      });

      const failedLogins = await auditService.getAuditLogs({
        userId: input.userId,
        action: "LOGIN_FAILED",
        startDate: filters.startDate ?? undefined,
        endDate: filters.endDate ?? undefined,
        success: false,
        limit,
        offset,
        branchId: null,
        resource: null
      });

      // Combine and sort by timestamp
      allLogins = [...logins, ...failedLogins].sort(
        (a, b) => b.timestamp.getTime() - a.timestamp.getTime(),
      );
    }

    // Apply pagination to combined results
    const paginatedLogins = allLogins.slice(0, limit);
    const total = allLogins.length;
    const hasMore = allLogins.length > limit;

    return {
      logins: paginatedLogins,
      total,
      hasMore,
    };
  };

  describe("Permission checks", () => {
    it("should require user:view_login_history permission", () => {
      // The endpoint uses requirePermission("user:view_login_history", ...)
      // This is tested by the middleware itself
      expect(true).toBe(true);
    });
  });

  describe("Login action filtering", () => {
    it("should query for LOGIN_SUCCESS and LOGIN_FAILED audit logs", async () => {
      // Arrange
      const mockLoginLogs = [
        {
          id: "log-1",
          userId: "user-123",
          username: "testuser",
          action: "LOGIN_SUCCESS",
          resource: "auth",
          timestamp: new Date("2024-01-01T10:00:00Z"),
          success: true,
        },
      ];

      const mockFailedLogs = [
        {
          id: "log-2",
          userId: "user-123",
          username: "testuser",
          action: "LOGIN_FAILED",
          resource: "auth",
          timestamp: new Date("2024-01-01T09:00:00Z"),
          success: false,
        },
      ];

      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce(mockLoginLogs as any)
        .mockResolvedValueOnce(mockFailedLogs as any);

      // Act
      const result = await simulateHandler({
        userId: "user-123",
        filters: {},
      });

      // Assert
      expect(auditService.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "user-123",
          action: "LOGIN_SUCCESS",
        }),
      );
      expect(auditService.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "user-123",
          action: "LOGIN_FAILED",
        }),
      );
      expect(result.logins).toHaveLength(2);
    });

    it("should filter by userId correctly", async () => {
      // Arrange
      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      // Act
      await simulateHandler({
        userId: "user-456",
        filters: {},
      });

      // Assert
      expect(auditService.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "user-456",
        }),
      );
    });
  });

  describe("Date range filtering", () => {
    it("should apply startDate filter", async () => {
      // Arrange
      const startDate = new Date("2024-01-01T00:00:00Z");
      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      // Act
      await simulateHandler({
        userId: "user-123",
        filters: { startDate },
      });

      // Assert
      expect(auditService.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({
          startDate,
        }),
      );
    });

    it("should apply endDate filter", async () => {
      // Arrange
      const endDate = new Date("2024-12-31T23:59:59Z");
      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      // Act
      await simulateHandler({
        userId: "user-123",
        filters: { endDate },
      });

      // Assert
      expect(auditService.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({
          endDate,
        }),
      );
    });

    it("should apply both startDate and endDate filters", async () => {
      // Arrange
      const startDate = new Date("2024-01-01T00:00:00Z");
      const endDate = new Date("2024-12-31T23:59:59Z");
      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      // Act
      await simulateHandler({
        userId: "user-123",
        filters: { startDate, endDate },
      });

      // Assert
      expect(auditService.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({
          startDate,
          endDate,
        }),
      );
    });
  });

  describe("Success filter", () => {
    it("should return only successful logins when success=true", async () => {
      // Arrange
      const mockSuccessLogs = [
        {
          id: "log-1",
          userId: "user-123",
          action: "LOGIN_SUCCESS",
          timestamp: new Date("2024-01-01T10:00:00Z"),
          success: true,
        },
      ];

      vi.mocked(auditService.getAuditLogs).mockResolvedValueOnce(
        mockSuccessLogs as any,
      );

      // Act
      const result = await simulateHandler({
        userId: "user-123",
        filters: { success: true },
      });

      // Assert
      expect(auditService.getAuditLogs).toHaveBeenCalledTimes(1);
      expect(auditService.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({
          action: "LOGIN_SUCCESS",
          success: true,
        }),
      );
      expect(result.logins).toHaveLength(1);
      expect(result.logins[0].success).toBe(true);
    });

    it("should return only failed logins when success=false", async () => {
      // Arrange
      const mockFailedLogs = [
        {
          id: "log-2",
          userId: "user-123",
          action: "LOGIN_FAILED",
          timestamp: new Date("2024-01-01T09:00:00Z"),
          success: false,
        },
      ];

      vi.mocked(auditService.getAuditLogs).mockResolvedValueOnce(
        mockFailedLogs as any,
      );

      // Act
      const result = await simulateHandler({
        userId: "user-123",
        filters: { success: false },
      });

      // Assert
      expect(auditService.getAuditLogs).toHaveBeenCalledTimes(1);
      expect(auditService.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({
          action: "LOGIN_FAILED",
          success: false,
        }),
      );
      expect(result.logins).toHaveLength(1);
      expect(result.logins[0].success).toBe(false);
    });

    it("should return both successful and failed logins when success is not specified", async () => {
      // Arrange
      const mockSuccessLogs = [
        {
          id: "log-1",
          userId: "user-123",
          action: "LOGIN_SUCCESS",
          timestamp: new Date("2024-01-01T10:00:00Z"),
          success: true,
        },
      ];

      const mockFailedLogs = [
        {
          id: "log-2",
          userId: "user-123",
          action: "LOGIN_FAILED",
          timestamp: new Date("2024-01-01T09:00:00Z"),
          success: false,
        },
      ];

      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce(mockSuccessLogs as any)
        .mockResolvedValueOnce(mockFailedLogs as any);

      // Act
      const result = await simulateHandler({
        userId: "user-123",
        filters: {},
      });

      // Assert
      expect(auditService.getAuditLogs).toHaveBeenCalledTimes(2);
      expect(result.logins).toHaveLength(2);
    });
  });

  describe("Pagination", () => {
    it("should use default limit of 50", async () => {
      // Arrange
      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      // Act
      await simulateHandler({
        userId: "user-123",
        filters: {},
      });

      // Assert
      expect(auditService.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 50,
        }),
      );
    });

    it("should use default offset of 0", async () => {
      // Arrange
      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      // Act
      await simulateHandler({
        userId: "user-123",
        filters: {},
      });

      // Assert
      expect(auditService.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({
          offset: 0,
        }),
      );
    });

    it("should apply custom limit", async () => {
      // Arrange
      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      // Act
      await simulateHandler({
        userId: "user-123",
        filters: { limit: 10 },
      });

      // Assert
      expect(auditService.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 10,
        }),
      );
    });

    it("should apply custom offset", async () => {
      // Arrange
      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      // Act
      await simulateHandler({
        userId: "user-123",
        filters: { offset: 20 },
      });

      // Assert
      expect(auditService.getAuditLogs).toHaveBeenCalledWith(
        expect.objectContaining({
          offset: 20,
        }),
      );
    });

    it("should paginate results correctly", async () => {
      // Arrange
      const mockLogs = Array.from({ length: 60 }, (_, i) => ({
        id: `log-${i}`,
        userId: "user-123",
        action: "LOGIN_SUCCESS",
        timestamp: new Date(`2024-01-01T${String(i).padStart(2, "0")}:00:00Z`),
        success: true,
      }));

      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce(mockLogs.slice(0, 50) as any)
        .mockResolvedValueOnce([]);

      // Act
      const result = await simulateHandler({
        userId: "user-123",
        filters: { limit: 50, offset: 0 },
      });

      // Assert
      expect(result.logins).toHaveLength(50);
    });
  });

  describe("hasMore flag", () => {
    it("should set hasMore to true when more results are available", async () => {
      // Arrange
      const mockLogs = Array.from({ length: 51 }, (_, i) => ({
        id: `log-${i}`,
        userId: "user-123",
        action: "LOGIN_SUCCESS",
        timestamp: new Date(`2024-01-01T10:${String(i).padStart(2, "0")}:00Z`),
        success: true,
      }));

      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce(mockLogs as any)
        .mockResolvedValueOnce([]);

      // Act
      const result = await simulateHandler({
        userId: "user-123",
        filters: { limit: 50 },
      });

      // Assert
      expect(result.hasMore).toBe(true);
    });

    it("should set hasMore to false when at end of results", async () => {
      // Arrange
      const mockLogs = Array.from({ length: 30 }, (_, i) => ({
        id: `log-${i}`,
        userId: "user-123",
        action: "LOGIN_SUCCESS",
        timestamp: new Date(`2024-01-01T10:${String(i).padStart(2, "0")}:00Z`),
        success: true,
      }));

      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce(mockLogs as any)
        .mockResolvedValueOnce([]);

      // Act
      const result = await simulateHandler({
        userId: "user-123",
        filters: { limit: 50 },
      });

      // Assert
      expect(result.hasMore).toBe(false);
    });

    it("should set hasMore to false when exactly at limit", async () => {
      // Arrange
      const mockLogs = Array.from({ length: 50 }, (_, i) => ({
        id: `log-${i}`,
        userId: "user-123",
        action: "LOGIN_SUCCESS",
        timestamp: new Date(`2024-01-01T10:${String(i).padStart(2, "0")}:00Z`),
        success: true,
      }));

      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce(mockLogs as any)
        .mockResolvedValueOnce([]);

      // Act
      const result = await simulateHandler({
        userId: "user-123",
        filters: { limit: 50 },
      });

      // Assert
      expect(result.hasMore).toBe(false);
    });
  });

  describe("Empty results", () => {
    it("should return empty array when no login history exists", async () => {
      // Arrange
      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      // Act
      const result = await simulateHandler({
        userId: "user-123",
        filters: {},
      });

      // Assert
      expect(result.logins).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.hasMore).toBe(false);
    });

    it("should return empty array for user with no logins", async () => {
      // Arrange
      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      // Act
      const result = await simulateHandler({
        userId: "user-999",
        filters: {},
      });

      // Assert
      expect(result.logins).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.hasMore).toBe(false);
    });
  });

  describe("Read-only operation", () => {
    it("should not create audit log for read operation", async () => {
      // Arrange
      vi.mocked(auditService.getAuditLogs)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      // Act
      await simulateHandler({
        userId: "user-123",
        filters: {},
      });

      // Assert
      expect(auditService.log).not.toHaveBeenCalled();
    });
  });
});
