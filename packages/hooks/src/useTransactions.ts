import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseQueryResult, UseMutationResult } from "@tanstack/react-query";
import type { User } from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Hook to fetch active users in the same branch
 *
 * @param branchId - Branch ID to filter users
 * @returns Query result with active users list
 *
 * @example
 * ```tsx
 * const { data: activeUsers, isLoading } = useActiveUsers("branch-123");
 * ```
 */
export function useActiveUsers(
  branchId?: string,
): UseQueryResult<User[], Error> {
  return useQuery({
    queryKey: ["users", "active", branchId],
    queryFn: () =>
      orpc.users.getAll.call({
        isActive: true,
        roleId: null,
        staffId: null,
        search: null,
      }),
    enabled: !!branchId,
  });
}

/**
 * Input for transferring transaction ownership
 */
export interface TransferTransactionOwnershipInput {
  transactionIds: string[];
  targetUserId: string;
  reason?: string;
}

/**
 * Response from transferring transaction ownership
 */
export interface TransferTransactionOwnershipResponse {
  success: boolean;
  transferredCount: number;
  targetUsername: string;
  message?: string;
}

/**
 * Hook to transfer transaction ownership
 *
 * @returns Mutation for transferring transaction ownership
 *
 * @example
 * ```tsx
 * const transferOwnership = useTransferTransactionOwnership();
 *
 * await transferOwnership.mutateAsync({
 *   transactionIds: ["txn-1", "txn-2"],
 *   targetUserId: "user-123",
 *   reason: "User on leave",
 * });
 * ```
 */
export function useTransferTransactionOwnership(): UseMutationResult<
  TransferTransactionOwnershipResponse,
  Error,
  TransferTransactionOwnershipInput
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: TransferTransactionOwnershipInput) => {
      // TODO: Replace with actual API call when backend is implemented
      // For now, return mock response for frontend development
      return new Promise<TransferTransactionOwnershipResponse>((resolve) => {
        setTimeout(() => {
          resolve({
            success: true,
            transferredCount: input.transactionIds.length,
            targetUsername: "Target User", // This will come from API
            message: "Transactions transferred successfully",
          });
        }, 1000);
      });
    },
    onSuccess: () => {
      // Invalidate held transactions to refresh the list
      queryClient.invalidateQueries({ queryKey: ["heldTransactions"] });
    },
  });
}
