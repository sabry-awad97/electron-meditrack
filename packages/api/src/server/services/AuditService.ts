import type { AuditLogDataService, AuditLog } from "@meditrack/db";
import {
  type AuditLogFilters,
  type ComplianceReport,
  type CreateAuditLogInput,
} from "@meditrack/schema";
import { Logger } from "@meditrack/logger";

/**
 * Audit Service
 *
 * Handles audit logging for compliance and security
 */
export class AuditService {
  private readonly logger = new Logger("AuditService");

  constructor(private auditLogService: AuditLogDataService) {}

  /**
   * Log an audit event
   */
  async log(input: CreateAuditLogInput): Promise<void> {
    await this.auditLogService.createAuditLog({
      userId: input.userId,
      username: input.username,
      branchId: input.branchId,
      action: input.action,
      resource: input.resource,
      resourceId: input.resourceId,
      details: input.details,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      success: input.success ?? true,
      errorMessage: input.errorMessage ?? null,
    });
  }

  /**
   * Query audit logs with filters
   */
  async query(filters: AuditLogFilters): Promise<AuditLog[]> {
    this.logger.info("Querying audit logs", { filters });

    return this.auditLogService.queryAuditLogs(filters);
  }

  /**
   * Get audit logs with detailed filters (for user activity log)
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
    this.logger.info("Getting audit logs", { filters });

    return this.auditLogService.getAuditLogs(filters);
  }

  /**
   * Export audit logs as JSON
   */
  async exportJSON(startDate: Date, endDate: Date): Promise<string> {
    this.logger.info("Exporting audit logs as JSON", { startDate, endDate });

    const logs = await this.auditLogService.queryAuditLogs({
      userId: null,
      action: null,
      resource: null,
      startDate,
      endDate,
      success: null,
    });

    return JSON.stringify(logs, null, 2);
  }

  /**
   * Export audit logs as CSV
   */
  async exportCSV(startDate: Date, endDate: Date): Promise<string> {
    this.logger.info("Exporting audit logs as CSV", { startDate, endDate });

    const logs = await this.auditLogService.queryAuditLogs({
      userId: null,
      action: null,
      resource: null,
      startDate,
      endDate,
      success: null,
    });

    if (logs.length === 0) {
      return "No audit logs found for the specified date range";
    }

    // CSV header
    const headers = [
      "Timestamp",
      "User ID",
      "Username",
      "Branch ID",
      "Action",
      "Resource",
      "Resource ID",
      "Success",
      "IP Address",
      "User Agent",
      "Details",
      "Error Message",
    ];

    // CSV rows
    const rows = logs.map((log) => [
      log.timestamp.toISOString(),
      log.userId || "",
      log.username || "",
      log.branchId || "",
      log.action,
      log.resource,
      log.resourceId || "",
      log.success ? "Yes" : "No",
      log.ipAddress || "",
      log.userAgent || "",
      log.details || "",
      log.errorMessage || "",
    ]);

    // Escape CSV values
    const escapeCsvValue = (value: string) => {
      if (value.includes(",") || value.includes('"') || value.includes("\n")) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    };

    // Build CSV
    const csv = [
      headers.join(","),
      ...rows.map((row) => row.map(escapeCsvValue).join(",")),
    ].join("\n");

    return csv;
  }

  /**
   * Generate compliance report
   */
  async generateComplianceReport(
    startDate: Date,
    endDate: Date,
  ): Promise<ComplianceReport> {
    this.logger.info("Generating compliance report", { startDate, endDate });

    const logs = await this.auditLogService.queryAuditLogs({
      userId: null,
      action: null,
      resource: null,
      startDate,
      endDate,
      success: null,
    });

    // Calculate summary statistics
    const totalActions = logs.length;
    const failedActions = logs.filter((log) => !log.success).length;
    const criticalActions = logs.filter(
      (log) =>
        log.action.includes("LOGIN_FAILED") ||
        log.action.includes("PERMISSION_DENIED") ||
        log.action.includes("PASSWORD") ||
        log.action.includes("USER_"),
    ).length;
    const uniqueUsers = new Set(logs.map((log) => log.userId).filter(Boolean))
      .size;

    // Group by user
    const userMap = new Map<
      string,
      { username: string; total: number; failed: number }
    >();
    for (const log of logs) {
      if (!log.userId) continue;

      const existing = userMap.get(log.userId) || {
        username: log.username || "Unknown",
        total: 0,
        failed: 0,
      };
      existing.total++;
      if (!log.success) existing.failed++;
      userMap.set(log.userId, existing);
    }

    const actionsByUser = Array.from(userMap.entries()).map(
      ([userId, data]) => ({
        userId,
        username: data.username,
        totalActions: data.total,
        failedActions: data.failed,
      }),
    );

    // Group by resource
    const resourceMap = new Map<string, { total: number; failed: number }>();
    for (const log of logs) {
      const existing = resourceMap.get(log.resource) || {
        total: 0,
        failed: 0,
      };
      existing.total++;
      if (!log.success) existing.failed++;
      resourceMap.set(log.resource, existing);
    }

    const actionsByResource = Array.from(resourceMap.entries()).map(
      ([resource, data]) => ({
        resource,
        totalActions: data.total,
        failedActions: data.failed,
      }),
    );

    // Security events (failed logins, permission denials, etc.)
    const securityEvents = logs
      .filter(
        (log) =>
          log.action.includes("LOGIN_FAILED") ||
          log.action.includes("PERMISSION_DENIED") ||
          log.action.includes("ACCOUNT_LOCKED"),
      )
      .map((log) => ({
        timestamp: log.timestamp,
        userId: log.userId || "Unknown",
        username: log.username || "Unknown",
        action: log.action,
        details: log.details || "",
      }));

    return {
      period: { startDate, endDate },
      summary: {
        totalActions,
        failedActions,
        criticalActions,
        uniqueUsers,
      },
      actionsByUser,
      actionsByResource,
      securityEvents,
    };
  }
}
