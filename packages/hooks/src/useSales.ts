import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseQueryResult, UseMutationResult } from "@tanstack/react-query";
import type {
  HeldTransaction,
  HoldTransactionInput,
  ResumeTransactionResponse,
} from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Hook to fetch all held transactions
 *
 * @returns Query result with held transactions list
 *
 * @example
 * ```tsx
 * const { data: heldTransactions, isLoading } = useHeldTransactions();
 * ```
 */
export function useHeldTransactions(): UseQueryResult<
  HeldTransaction[],
  Error
> {
  return useQuery({
    queryKey: ["heldTransactions"],
    queryFn: () => orpc.heldTransactions.getAll.call(),
    refetchInterval: 30000, // Refetch every 30 seconds to show new holds from other terminals
  });
}

/**
 * Hook to fetch a specific held transaction by ID
 *
 * @param id - Held transaction ID
 * @param enabled - Whether the query should run
 * @returns Query result with held transaction
 *
 * @example
 * ```tsx
 * const { data: transaction } = useHeldTransaction("held-123");
 * ```
 */
export function useHeldTransaction(
  id: string,
  enabled: boolean = true,
): UseQueryResult<HeldTransaction | null, Error> {
  return useQuery({
    queryKey: ["heldTransaction", id],
    queryFn: () => orpc.heldTransactions.getById.call(id),
    enabled,
  });
}

/**
 * Hook to hold a transaction
 *
 * @returns Mutation result
 *
 * @example
 * ```tsx
 * const holdTransaction = useHoldTransaction();
 *
 * await holdTransaction.mutateAsync({
 *   cashierId: "user-1",
 *   cashierName: "John Doe",
 *   registerId: "REG-1",
 *   cartItems: [...],
 *   // ... other fields
 * });
 * ```
 */
export function useHoldTransaction(): UseMutationResult<
  HeldTransaction,
  Error,
  HoldTransactionInput
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: HoldTransactionInput) =>
      orpc.heldTransactions.hold.call(input),
    onSuccess: () => {
      // Invalidate held transactions list to show the new hold
      queryClient.invalidateQueries({ queryKey: ["heldTransactions"] });
    },
  });
}

/**
 * Hook to resume a held transaction
 *
 * @returns Mutation result
 *
 * @example
 * ```tsx
 * const resumeTransaction = useResumeTransaction();
 *
 * const result = await resumeTransaction.mutateAsync({
 *   id: "held-123",
 *   resumedBy: "user-2",
 * });
 *
 * if (result.success) {
 *   // Load transaction into cart
 * }
 * ```
 */
export function useResumeTransaction(): UseMutationResult<
  ResumeTransactionResponse,
  Error,
  { id: string; resumedBy: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, resumedBy }: { id: string; resumedBy: string }) =>
      orpc.heldTransactions.resume.call({ id, resumedBy }),
    onSuccess: () => {
      // Invalidate held transactions list to remove the resumed transaction
      queryClient.invalidateQueries({ queryKey: ["heldTransactions"] });
    },
  });
}

/**
 * Hook to delete a held transaction
 *
 * @returns Mutation result
 *
 * @example
 * ```tsx
 * const deleteHeldTransaction = useDeleteHeldTransaction();
 *
 * await deleteHeldTransaction.mutateAsync("held-123");
 * ```
 */
export function useDeleteHeldTransaction(): UseMutationResult<
  boolean,
  Error,
  string
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => orpc.heldTransactions.delete.call(id),
    onSuccess: () => {
      // Invalidate held transactions list to remove the deleted transaction
      queryClient.invalidateQueries({ queryKey: ["heldTransactions"] });
    },
  });
}
