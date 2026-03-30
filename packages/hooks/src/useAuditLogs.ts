import { useQuery, useMutation } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import type { AuditLogFilters } from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Hook to fetch audit logs with optional filters
 *
 * @param filters - Optional filters for audit logs
 * @returns Query result with audit log list
 *
 * @example
 * ```tsx
 * const { data: logs, isLoading } = useAuditLogs({
 *   userId: "user-123",
 *   action: "LOGIN",
 *   startDate: new Date("2024-01-01"),
 *   endDate: new Date(),
 *   success: true,
 * });
 * ```
 */
export function useAuditLogs(filters: AuditLogFilters): UseQueryResult<
  Array<{
    id: string;
    timestamp: Date;
    userId: string | null;
    username: string | null;
    branchId: string | null;
    action: string;
    resource: string;
    resourceId: string | null;
    details: string | null;
    ipAddress: string | null;
    userAgent: string | null;
    success: boolean;
    errorMessage: string | null;
  }>,
  Error
> {
  return useQuery({
    queryKey: ["audit", "logs", filters],
    queryFn: () => orpc.audit.query.call(filters),
  });
}

/**
 * Hook to export audit logs as JSON
 *
 * @returns Mutation for exporting audit logs as JSON
 *
 * @example
 * ```tsx
 * const exportJSON = useExportAuditLogsJSON();
 * await exportJSON.mutateAsync({
 *   startDate: new Date("2024-01-01"),
 *   endDate: new Date(),
 * });
 * ```
 */
export function useExportAuditLogsJSON() {
  return useMutation({
    mutationFn: (params: { startDate: Date; endDate: Date }) =>
      orpc.audit.exportJSON.call(params),
  });
}

/**
 * Hook to export audit logs as CSV
 *
 * @returns Mutation for exporting audit logs as CSV
 *
 * @example
 * ```tsx
 * const exportCSV = useExportAuditLogsCSV();
 * await exportCSV.mutateAsync({
 *   startDate: new Date("2024-01-01"),
 *   endDate: new Date(),
 * });
 * ```
 */
export function useExportAuditLogsCSV() {
  return useMutation({
    mutationFn: (params: { startDate: Date; endDate: Date }) =>
      orpc.audit.exportCSV.call(params),
  });
}

/**
 * Hook to generate compliance report
 *
 * @returns Mutation for generating compliance report
 *
 * @example
 * ```tsx
 * const generateReport = useComplianceReport();
 * const report = await generateReport.mutateAsync({
 *   startDate: new Date("2024-01-01"),
 *   endDate: new Date(),
 * });
 * ```
 */
export function useComplianceReport() {
  return useMutation({
    mutationFn: (params: { startDate: Date; endDate: Date }) =>
      orpc.audit.complianceReport.call(params),
  });
}

/**
 * Query keys for audit logs
 * Used for cache invalidation and prefetching
 */
export const auditLogQueryKeys = {
  all: ["audit"] as const,
  logs: (filters: AuditLogFilters) => ["audit", "logs", filters] as const,
};
