import type { PermissionDataService, UserDataService } from "@meditrack/db";
import { Logger } from "@meditrack/logger";

/**
 * Permission cache entry
 */
interface PermissionCacheEntry {
  permissions: string[];
  timestamp: number;
}

/**
 * Permission Service
 *
 * Handles permission checking, caching, and role hierarchy
 */
export class PermissionService {
  private readonly logger = new Logger("PermissionService");
  private readonly cache = new Map<string, PermissionCacheEntry>();
  private readonly CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

  constructor(
    private permissionDataService: PermissionDataService,
    private userDataService: UserDataService,
  ) {}

  /**
   * Check if user has a specific permission
   * Uses cache for performance (<50ms target)
   */
  async hasPermission(userId: string, permission: string): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId);

    // Check for wildcard permission (admin)
    if (permissions.includes("*")) {
      return true;
    }

    // Check for exact permission match
    return permissions.includes(permission);
  }

  /**
   * Get all permissions for a user
   * Cached for performance
   */
  async getUserPermissions(userId: string): Promise<string[]> {
    // Check cache first
    const cached = this.cache.get(userId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL_MS) {
      return cached.permissions;
    }

    // Fetch user to get role
    const user = await this.userDataService.getUserById(userId);
    if (!user) {
      this.logger.warn("User not found for permission check", { userId });
      return [];
    }

    // Get permissions for user's role
    const permissions =
      await this.permissionDataService.getPermissionNamesForRole(user.roleId);

    // Cache the result
    this.cache.set(userId, {
      permissions,
      timestamp: Date.now(),
    });

    return permissions;
  }

  /**
   * Invalidate permission cache for a user
   * Called when user role changes
   */
  invalidateUserCache(userId: string): void {
    this.cache.delete(userId);
    this.logger.debug("Permission cache invalidated", { userId });
  }

  /**
   * Invalidate all permission caches
   * Called when roles or permissions are modified
   */
  invalidateAllCaches(): void {
    this.cache.clear();
    this.logger.debug("All permission caches invalidated");
  }

  /**
   * Get permissions for a role
   */
  async getRolePermissions(roleId: string): Promise<string[]> {
    return this.permissionDataService.getPermissionNamesForRole(roleId);
  }

  /**
   * Check if a role has a specific permission
   */
  async roleHasPermission(
    roleId: string,
    permission: string,
  ): Promise<boolean> {
    const permissions = await this.getRolePermissions(roleId);
    return permissions.includes("*") || permissions.includes(permission);
  }
}
