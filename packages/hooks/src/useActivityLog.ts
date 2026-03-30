import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import type { AuditLog } from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Query keys for activity log queries
 */
export const activityLogQueryKeys = {
  all: ["activityLog"] as const,
  byUser: (userId: string) => ["activityLog", "user", userId] as const,
  filtered: (
    userId: string,
    filters: {
      startDate: Date | null;
      endDate: Date | null;
      action: string | null;
      success: boolean | null;
      limit: number | null;
      offset: number | null;
    },
  ) => ["activityLog", "user", userId, filters] as const,
} as const;

interface ActivityLogFilters {
  startDate: Date | null;
  endDate: Date | null;
  action: string | null;
  success: boolean | null;
  limit: number | null;
  offset: number | null;
}

interface ActivityLogResult {
  logs: AuditLog[];
  total: number;
  hasMore: boolean;
}

/**
 * Hook to fetch user activity logs
 *
 * @param userId - User ID to fetch logs for
 * @param filters - Optional filters (dates, action, success, pagination)
 * @param enabled - Whether to run the query (default: true)
 * @returns Query result with logs, total count, and hasMore flag
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useActivityLog("user-id", {
 *   startDate: new Date("2024-01-01"),
 *   limit: 50,
 *   offset: 0,
 * });
 *
 * if (data) {
 *   console.log("Logs:", data.logs);
 *   console.log("Has more:", data.hasMore);
 * }
 * ```
 */
export function useActivityLog(
  userId: string,
  filters: ActivityLogFilters = {
    startDate: null,
    endDate: null,
    action: null,
    success: null,
    limit: null,
    offset: null,
  },
  enabled = true,
): UseQueryResult<ActivityLogResult, Error> {
  return useQuery({
    queryKey: activityLogQueryKeys.filtered(userId, filters),
    queryFn: () =>
      orpc.users.viewActivityLog.call({
        userId,
        filters: {
          startDate: filters.startDate,
          endDate: filters.endDate,
          action: filters.action,
          success: filters.success,
          limit: filters.limit ?? 50,
          offset: filters.offset ?? 0,
        },
      }),
    enabled: enabled && !!userId,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}
