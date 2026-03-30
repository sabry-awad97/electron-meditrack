import { useQuery } from "@tanstack/react-query";
import { orpc } from "./orpc";

/**
 * Query keys for IP address queries
 */
export const ipAddressQueryKeys = {
  current: ["ipAddress", "current"] as const,
} as const;

/**
 * Query options for IP address
 * Export for use in route loaders and prefetching
 */
export function ipAddressQueryOptions() {
  return {
    queryKey: ipAddressQueryKeys.current,
    queryFn: () => orpc.system.getIPAddress.call(),
    staleTime: 5 * 60 * 1000, // 5 minutes - IP doesn't change often
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 2, // Retry twice if it fails
  };
}

/**
 * Hook to fetch current IP address
 *
 * @returns Query result with IP address and type (public/local)
 *
 * @example
 * ```tsx
 * const { data: ipInfo, isLoading } = useIPAddress();
 * if (ipInfo) {
 *   console.log("IP:", ipInfo.ipAddress, "Type:", ipInfo.type);
 * }
 * ```
 */
export function useIPAddress() {
  return useQuery(ipAddressQueryOptions());
}

/**
 * Prefetch IP address for route loaders
 */
export async function prefetchIPAddress(queryClient: any) {
  await queryClient.prefetchQuery(ipAddressQueryOptions());
}
