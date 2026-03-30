import type { AuditLog } from "../../prisma/generated/client";
import { Prisma } from "../../prisma/generated/client";
import type { AuditLogFilters } from "@meditrack/schema";
import { BaseDataService } from "./BaseDataService";

/**
 * Audit Log Data Access Service
 *
 * Encapsulates all database operations for AuditLog entities.
 * Provides immutable audit trail for compliance.
 *
 * @note Placeholder implementation - Task T020
 */
export class AuditLogDataService extends BaseDataService {
  /**
   * Create audit log entry
   * @note Audit logs are immutable - no update or delete methods
   */
  async createAuditLog(
    data: Omit<AuditLog, "id" | "timestamp">,
  ): Promise<AuditLog> {
    this.logOperation("createAuditLog", {
      action: data.action,
      userId: data.userId,
    });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.auditLog.create({
          data: {
            ...data,
            timestamp: new Date(),
          },
        }),
      "createAuditLog",
    );
  }

  /**
   * Get audit logs with filters
   */
  async getAuditLogs(filters: {
    userId: string | null;
    branchId: string | null;
    action: string | null;
    resource: string | null;
    success: boolean | null;
    startDate: Date | null;
    endDate: Date | null;
    limit: number;
    offset: number;
  }): Promise<AuditLog[]> {
    this.logOperation("getAuditLogs", filters);

    const where: Prisma.AuditLogWhereInput = {};

    if (filters.userId) where.userId = filters.userId;
    if (filters.branchId) where.branchId = filters.branchId;
    if (filters.action) where.action = filters.action;
    if (filters.resource) where.resource = filters.resource;
    if (filters.success !== undefined && filters.success !== null)
      where.success = filters.success;

    if (filters.startDate || filters.endDate) {
      where.timestamp = {};
      if (filters.startDate) where.timestamp.gte = filters.startDate;
      if (filters.endDate) where.timestamp.lte = filters.endDate;
    }

    return this.executeWithErrorHandling(
      () =>
        this.prisma.auditLog.findMany({
          where,
          orderBy: { timestamp: "desc" },
          take: filters.limit ?? 100,
          skip: filters.offset ?? 0,
        }),
      "getAuditLogs",
    );
  }

  /**
   * Get audit logs for specific user
   */
  async getUserAuditLogs(
    userId: string,
    startDate: Date | null,
    endDate: Date | null,
  ): Promise<AuditLog[]> {
    this.logOperation("getUserAuditLogs", { userId });

    return this.getAuditLogs({
      userId,
      startDate,
      endDate,
      limit: 1000,
      branchId: null,
      action: null,
      resource: null,
      success: null,
      offset: 0,
    });
  }

  /**
   * Get audit logs for specific resource
   */
  async getResourceAuditLogs(
    resource: string,
    resourceId: string,
  ): Promise<AuditLog[]> {
    this.logOperation("getResourceAuditLogs", { resource, resourceId });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.auditLog.findMany({
          where: {
            resource,
            resourceId,
          },
          orderBy: { timestamp: "desc" },
        }),
      "getResourceAuditLogs",
    );
  }

  /**
   * Count audit logs matching filters
   */
  async countAuditLogs(filters: {
    userId?: string;
    branchId?: string;
    action?: string;
    resource?: string;
    success?: boolean;
    startDate?: Date;
    endDate?: Date;
  }): Promise<number> {
    this.logOperation("countAuditLogs", filters);

    const where: Prisma.AuditLogWhereInput = {};

    if (filters.userId) where.userId = filters.userId;
    if (filters.branchId) where.branchId = filters.branchId;
    if (filters.action) where.action = filters.action;
    if (filters.resource) where.resource = filters.resource;
    if (filters.success !== undefined) where.success = filters.success;

    if (filters.startDate || filters.endDate) {
      where.timestamp = {};
      if (filters.startDate) where.timestamp.gte = filters.startDate;
      if (filters.endDate) where.timestamp.lte = filters.endDate;
    }

    return this.executeWithErrorHandling(
      () => this.prisma.auditLog.count({ where }),
      "countAuditLogs",
    );
  }

  /**
   * Get failed login attempts for user
   */
  async getFailedLoginAttempts(
    usernameOrEmail: string,
    since: Date,
  ): Promise<number> {
    this.logOperation("getFailedLoginAttempts", { usernameOrEmail });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.auditLog.count({
          where: {
            action: "user:login",
            success: false,
            details: {
              contains: usernameOrEmail,
            },
            timestamp: {
              gte: since,
            },
          },
        }),
      "getFailedLoginAttempts",
    );
  }

  /**
   * Query audit logs with filters (for export and reporting)
   */
  async queryAuditLogs(filters: AuditLogFilters): Promise<AuditLog[]> {
    this.logOperation("queryAuditLogs", filters);

    const where: Prisma.AuditLogWhereInput = {};

    if (filters.userId) where.userId = filters.userId;
    if (filters.action) where.action = filters.action;
    if (filters.resource) where.resource = filters.resource;
    if (filters.success !== null) where.success = filters.success;

    if (filters.startDate || filters.endDate) {
      where.timestamp = {};
      if (filters.startDate) where.timestamp.gte = filters.startDate;
      if (filters.endDate) where.timestamp.lte = filters.endDate;
    }

    return this.executeWithErrorHandling(
      () =>
        this.prisma.auditLog.findMany({
          where,
          orderBy: { timestamp: "desc" },
        }),
      "queryAuditLogs",
    );
  }
}
