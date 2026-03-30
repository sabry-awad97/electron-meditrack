import { useQuery } from "@tanstack/react-query";
import { orpc } from "./orpc";

/**
 * Query keys for device info queries
 */
export const deviceInfoQueryKeys = {
  current: ["deviceInfo", "current"] as const,
} as const;

/**
 * Query options for device info
 * Export for use in route loaders and prefetching
 */
export function deviceInfoQueryOptions() {
  return {
    queryKey: deviceInfoQueryKeys.current,
    queryFn: () => orpc.system.getDeviceInfo.call(),
    staleTime: Infinity, // Device info never changes for this machine
    gcTime: Infinity, // Keep in cache forever
    retry: 1, // Only retry once if it fails
  };
}

/**
 * Hook to fetch current device information
 *
 * @returns Query result with device ID and device name
 *
 * @example
 * ```tsx
 * const { data: deviceInfo, isLoading } = useDeviceInfo();
 * if (deviceInfo) {
 *   console.log("Device ID:", deviceInfo.deviceId);
 *   console.log("Device Name:", deviceInfo.deviceName);
 * }
 * ```
 */
export function useDeviceInfo() {
  return useQuery(deviceInfoQueryOptions());
}

/**
 * Prefetch device info for route loaders
 */
export async function prefetchDeviceInfo(queryClient: any) {
  await queryClient.prefetchQuery(deviceInfoQueryOptions());
}
