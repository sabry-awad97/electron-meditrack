import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import type { Role } from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Hook to fetch all roles
 *
 * @returns Query result with roles list ordered by level
 *
 * @example
 * ```tsx
 * const { data: roles, isLoading } = useRoles();
 * ```
 */
export function useRoles(): UseQueryResult<Role[], Error> {
  return useQuery({
    queryKey: ["roles"],
    queryFn: () => orpc.roles.getAll.call(),
    staleTime: 10 * 60 * 1000, // 10 minutes (roles rarely change)
  });
}

/**
 * Hook to fetch a single role by ID
 *
 * @param roleId - Role ID to fetch
 * @returns Query result with role data
 *
 * @example
 * ```tsx
 * const { data: role, isLoading } = useRole("role-123");
 * ```
 */
export function useRole(roleId: string): UseQueryResult<Role | null, Error> {
  return useQuery({
    queryKey: ["roles", roleId],
    queryFn: () => orpc.roles.getById.call({ id: roleId }),
    enabled: !!roleId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Hook to fetch a role by name
 *
 * @param name - Role name (ADMIN, MANAGER, PHARMACIST, CASHIER)
 * @returns Query result with role data
 *
 * @example
 * ```tsx
 * const { data: role, isLoading } = useRoleByName("ADMIN");
 * ```
 */
export function useRoleByName(
  name: string,
): UseQueryResult<Role | null, Error> {
  return useQuery({
    queryKey: ["roles", "name", name],
    queryFn: () => orpc.roles.getByName.call({ name }),
    enabled: !!name,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Query keys for roles
 * Used for cache invalidation and prefetching
 */
export const roleQueryKeys = {
  all: ["roles"] as const,
  lists: () => [...roleQueryKeys.all, "list"] as const,
  details: () => [...roleQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...roleQueryKeys.details(), id] as const,
  byName: (name: string) => [...roleQueryKeys.all, "name", name] as const,
};
