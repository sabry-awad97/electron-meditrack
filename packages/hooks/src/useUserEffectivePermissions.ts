import { useQuery } from "@tanstack/react-query";
import { orpc } from "./orpc";

/**
 * Hook for fetching user's effective permissions
 *
 * @param userId - User ID to fetch permissions for
 * @param enabled - Whether to enable the query (default: true)
 * @returns Query result with permissions data
 *
 * @example
 * ```tsx
 * const { data, isLoading, error } = useUserEffectivePermissions(userId);
 * const permissions = data?.permissions || [];
 * const role = data?.role || "USER";
 * ```
 */
export function useUserEffectivePermissions(
  userId: string,
  enabled: boolean = true,
) {
  return useQuery({
    queryKey: ["users", "permissions", userId],
    queryFn: () => orpc.users.viewEffectivePermissions.call({ userId }),
    enabled: enabled && !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}
