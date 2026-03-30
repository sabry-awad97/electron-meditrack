import { useAuth } from "./useAuth";

/**
 * Hook for checking user permissions
 *
 * @param token - JWT session token (optional)
 * @returns Object with permission checking functions
 *
 * @example
 * ```tsx
 * const { hasPermission, isAdmin } = usePermissions(token);
 * if (hasPermission("product:create")) {
 *   // User can create products
 * }
 * ```
 */
export function usePermissions(token?: string) {
  const { permissions } = useAuth(token);

  /**
   * Check if user has a specific permission
   *
   * @param permission - Permission to check (e.g., "product:create")
   * @returns True if user has the permission
   */
  const hasPermission = (permission: string): boolean => {
    if (!permissions || permissions.length === 0) {
      return false;
    }

    // Check for wildcard permission (admin)
    if (permissions.includes("*")) {
      return true;
    }

    // Check for exact permission match
    const result = permissions.includes(permission);
    return result;
  };

  /**
   * Check if user has any of the specified permissions
   *
   * @param permissionList - Array of permissions to check
   * @returns True if user has at least one permission
   */
  const hasAnyPermission = (permissionList: string[]): boolean => {
    return permissionList.some((permission) => hasPermission(permission));
  };

  /**
   * Check if user has all of the specified permissions
   *
   * @param permissionList - Array of permissions to check
   * @returns True if user has all permissions
   */
  const hasAllPermissions = (permissionList: string[]): boolean => {
    return permissionList.every((permission) => hasPermission(permission));
  };

  return {
    permissions: permissions || [],
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isAdmin: hasPermission("*"),
  };
}
