import type { Permission } from "../../prisma/generated/client";
import { BaseDataService } from "./BaseDataService";

/**
 * Permission Data Access Service
 *
 * Encapsulates all database operations for Permission entities.
 * Manages permissions for RBAC system.
 *
 * @note Placeholder implementation - Task T022
 */
export class PermissionDataService extends BaseDataService {
  /**
   * Get all permissions
   */
  async getAllPermissions(): Promise<Permission[]> {
    this.logOperation("getAllPermissions");

    return this.executeWithErrorHandling(
      () =>
        this.prisma.permission.findMany({
          orderBy: [{ resource: "asc" }, { action: "asc" }],
        }),
      "getAllPermissions",
    );
  }

  /**
   * Get permission by ID
   */
  async getPermissionById(id: string): Promise<Permission | null> {
    this.logOperation("getPermissionById", { id });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.permission.findUnique({
          where: { id },
        }),
      "getPermissionById",
    );
  }

  /**
   * Get permission by name (resource:action)
   */
  async getPermissionByName(name: string): Promise<Permission | null> {
    this.logOperation("getPermissionByName", { name });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.permission.findUnique({
          where: { name },
        }),
      "getPermissionByName",
    );
  }

  /**
   * Get permissions by resource
   */
  async getPermissionsByResource(resource: string): Promise<Permission[]> {
    this.logOperation("getPermissionsByResource", { resource });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.permission.findMany({
          where: { resource },
          orderBy: { action: "asc" },
        }),
      "getPermissionsByResource",
    );
  }

  /**
   * Create new permission
   */
  async createPermission(
    data: Omit<Permission, "id" | "createdAt">,
  ): Promise<Permission> {
    this.logOperation("createPermission", data);

    return this.executeWithErrorHandling(
      () =>
        this.prisma.permission.create({
          data,
        }),
      "createPermission",
    );
  }

  /**
   * Get permissions for role
   */
  async getPermissionsForRole(roleId: string): Promise<Permission[]> {
    this.logOperation("getPermissionsForRole", { roleId });

    return this.executeWithErrorHandling(async () => {
      const rolePermissions = await this.prisma.rolePermission.findMany({
        where: { roleId },
        include: { permission: true },
      });

      return rolePermissions.map((rp) => rp.permission);
    }, "getPermissionsForRole");
  }

  /**
   * Assign permissions to role
   */
  async assignPermissionsToRole(
    roleId: string,
    permissionIds: string[],
  ): Promise<void> {
    this.logOperation("assignPermissionsToRole", { roleId, permissionIds });

    await this.executeWithErrorHandling(async () => {
      // Remove existing permissions
      await this.prisma.rolePermission.deleteMany({
        where: { roleId },
      });

      // Add new permissions
      await this.prisma.rolePermission.createMany({
        data: permissionIds.map((permissionId) => ({
          roleId,
          permissionId,
        })),
      });
    }, "assignPermissionsToRole");
  }

  /**
   * Check if role has permission
   */
  async roleHasPermission(
    roleId: string,
    permissionName: string,
  ): Promise<boolean> {
    this.logOperation("roleHasPermission", { roleId, permissionName });

    return this.executeWithErrorHandling(async () => {
      const count = await this.prisma.rolePermission.count({
        where: {
          roleId,
          permission: {
            name: permissionName,
          },
        },
      });

      return count > 0;
    }, "roleHasPermission");
  }

  /**
   * Get permission names for role (for caching)
   */
  async getPermissionNamesForRole(roleId: string): Promise<string[]> {
    this.logOperation("getPermissionNamesForRole", { roleId });

    return this.executeWithErrorHandling(async () => {
      const permissions = await this.getPermissionsForRole(roleId);
      return permissions.map((p) => p.name);
    }, "getPermissionNamesForRole");
  }
}
