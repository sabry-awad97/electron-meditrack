import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import type { AuditLog } from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Query keys for login history queries
 */
export const loginHistoryQueryKeys = {
  all: ["loginHistory"] as const,
  byUser: (userId: string) => ["loginHistory", "user", userId] as const,
  filtered: (
    userId: string,
    filters: {
      startDate?: Date;
      endDate?: Date;
      success?: boolean;
      limit?: number;
      offset?: number;
    },
  ) => ["loginHistory", "user", userId, filters] as const,
} as const;

interface LoginHistoryFilters {
  startDate?: Date;
  endDate?: Date;
  success?: boolean;
  limit?: number;
  offset?: number;
}

interface LoginHistoryResult {
  logins: AuditLog[];
  total: number;
  hasMore: boolean;
}

/**
 * Hook to fetch user login history
 *
 * @param userId - User ID to fetch login history for
 * @param filters - Optional filters (dates, success, pagination)
 * @param enabled - Whether to run the query (default: true)
 * @returns Query result with logins, total count, and hasMore flag
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useUserLoginHistory("user-id", {
 *   startDate: new Date("2024-01-01"),
 *   limit: 50,
 *   offset: 0,
 * });
 *
 * if (data) {
 *   console.log("Logins:", data.logins);
 *   console.log("Has more:", data.hasMore);
 * }
 * ```
 */
export function useUserLoginHistory(
  userId: string,
  filters: LoginHistoryFilters = {},
  enabled = true,
): UseQueryResult<LoginHistoryResult, Error> {
  return useQuery({
    queryKey: loginHistoryQueryKeys.filtered(userId, filters),
    queryFn: () =>
      orpc.users.viewLoginHistory.call({
        userId,
        filters: {
          startDate: filters.startDate,
          endDate: filters.endDate,
          success: filters.success ?? null,
          limit: filters.limit ?? 50,
          offset: filters.offset ?? 0,
        },
      }),
    enabled: enabled && !!userId,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}
