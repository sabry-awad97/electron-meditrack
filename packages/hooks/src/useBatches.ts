import { useQuery } from "@tanstack/react-query";
import { orpc } from "./orpc";

/**
 * Hook to fetch batches for a specific product (including expired)
 */
export function useBatchesByProduct(productId: string) {
  return useQuery({
    queryKey: ["batches", "product", productId],
    queryFn: () => orpc.batches.getByProductId.call(productId),
    enabled: !!productId,
  });
}

/**
 * Hook to fetch active batches for a specific product (excluding expired)
 */
export function useActiveBatchesByProduct(productId: string) {
  return useQuery({
    queryKey: ["batches", "product", "active", productId],
    queryFn: () => orpc.batches.getActiveByProductId.call(productId),
    enabled: !!productId,
  });
}

/**
 * Hook to fetch a single batch by ID
 */
export function useBatch(batchId: string) {
  return useQuery({
    queryKey: ["batches", batchId],
    queryFn: () => orpc.batches.getById.call(batchId),
    enabled: !!batchId,
  });
}

/**
 * Hook to fetch all batches
 */
export function useAllBatches() {
  return useQuery({
    queryKey: ["batches", "all"],
    queryFn: () => orpc.batches.getAll.call(),
  });
}

/**
 * Hook to fetch expiring batches
 */
export function useExpiringBatches(daysThreshold: number | null = null) {
  return useQuery({
    queryKey: ["batches", "expiring", daysThreshold],
    queryFn: () => orpc.batches.getExpiring.call(daysThreshold),
  });
}

/**
 * Hook to fetch expired batches
 */
export function useExpiredBatches() {
  return useQuery({
    queryKey: ["batches", "expired"],
    queryFn: () => orpc.batches.getExpired.call(),
  });
}
