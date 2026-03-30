import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import type { HeldTransaction } from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Query keys for user held transactions queries
 */
export const userHeldTransactionsQueryKeys = {
  all: ["userHeldTransactions"] as const,
  byUser: (userId: string) => ["userHeldTransactions", "user", userId] as const,
} as const;

interface UserHeldTransactionsResult {
  transactions: HeldTransaction[];
  total: number;
}

/**
 * Hook to fetch user's held transactions
 *
 * @param userId - User ID to fetch held transactions for
 * @param enabled - Whether to run the query (default: true)
 * @returns Query result with transactions array and total count
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useUserHeldTransactions("user-id");
 *
 * if (data) {
 *   console.log("Transactions:", data.transactions);
 *   console.log("Total:", data.total);
 * }
 * ```
 */
export function useUserHeldTransactions(
  userId: string,
  enabled = true,
): UseQueryResult<UserHeldTransactionsResult, Error> {
  return useQuery({
    queryKey: userHeldTransactionsQueryKeys.byUser(userId),
    queryFn: () =>
      orpc.users.viewHeldTransactions.call({
        userId,
      }),
    enabled: enabled && !!userId,
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}
