import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import type { SystemInfo } from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Hook to fetch system information
 * @returns Query result with system info (platform, arch, version)
 */
export function useSystemInfo(): UseQueryResult<SystemInfo, Error> {
  return useQuery(
    orpc.system.getSystemInfo.queryOptions({
      input: undefined,
    }),
  );
}
