import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import type { PingResponse } from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Hook to ping the server
 * @returns Query result with ping response
 */
export function usePing(): UseQueryResult<PingResponse, Error> {
  return useQuery(
    orpc.system.ping.queryOptions({
      input: undefined,
    }),
  );
}
