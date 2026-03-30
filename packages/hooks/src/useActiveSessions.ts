import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import type { SessionWithBranch } from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Query keys for active sessions queries
 */
export const activeSessionsQueryKeys = {
  all: ["activeSessions"] as const,
  byUser: (userId: string) => ["activeSessions", "user", userId] as const,
} as const;

interface ActiveSessionsResult {
  sessions: SessionWithBranch[];
}

/**
 * Hook to fetch user active sessions
 *
 * @param userId - User ID to fetch sessions for
 * @param enabled - Whether to run the query (default: true)
 * @returns Query result with sessions array
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useActiveSessions("user-id");
 *
 * if (data) {
 *   console.log("Sessions:", data.sessions);
 * }
 * ```
 */
export function useActiveSessions(
  userId: string,
  enabled = true,
): UseQueryResult<ActiveSessionsResult, Error> {
  return useQuery({
    queryKey: activeSessionsQueryKeys.byUser(userId),
    queryFn: () =>
      orpc.users.viewActiveSessions.call({
        userId,
      }),
    enabled: enabled && !!userId,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}
