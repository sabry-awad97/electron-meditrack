import type {
  Role,
  Permission,
  RolePermission,
} from "../../prisma/generated/client";
import { BaseDataService } from "./BaseDataService";

/**
 * Role Data Access Service
 *
 * Encapsulates all database operations for Role entities.
 * Manages roles and their permissions for RBAC.
 *
 * @note Placeholder implementation - Task T021
 */
export class RoleDataService extends BaseDataService {
  /**
   * Get all roles
   */
  async getAllRoles(): Promise<Role[]> {
    this.logOperation("getAllRoles");

    return this.executeWithErrorHandling(
      () =>
        this.prisma.role.findMany({
          orderBy: { level: "asc" },
        }),
      "getAllRoles",
    );
  }

  /**
   * Get role by ID
   */
  async getRoleById(id: string): Promise<Role | null> {
    this.logOperation("getRoleById", { id });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.role.findUnique({
          where: { id },
        }),
      "getRoleById",
    );
  }

  /**
   * Get role by name
   */
  async getRoleByName(name: string): Promise<Role | null> {
    this.logOperation("getRoleByName", { name });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.role.findUnique({
          where: { name },
        }),
      "getRoleByName",
    );
  }

  /**
   * Create new role
   */
  async createRole(
    data: Omit<Role, "id" | "createdAt" | "updatedAt">,
  ): Promise<Role> {
    this.logOperation("createRole", data);

    return this.executeWithErrorHandling(
      () =>
        this.prisma.role.create({
          data,
        }),
      "createRole",
    );
  }

  /**
   * Update existing role
   */
  async updateRole(
    id: string,
    data: Partial<Omit<Role, "id" | "createdAt" | "updatedAt">>,
  ): Promise<Role | null> {
    this.logOperation("updateRole", { id, data });

    return this.executeWithErrorHandling(async () => {
      try {
        return await this.prisma.role.update({
          where: { id },
          data,
        });
      } catch (error: any) {
        if (error.code === "P2025") {
          return null; // Record not found
        }
        throw error;
      }
    }, "updateRole");
  }

  /**
   * Delete role (only if not system role and no users assigned)
   */
  async deleteRole(id: string): Promise<boolean> {
    this.logOperation("deleteRole", { id });

    return this.executeWithErrorHandling(async () => {
      try {
        // Check if system role
        const role = await this.prisma.role.findUnique({
          where: { id },
          include: { users: true },
        });

        if (!role) return false;
        if (role.isSystem) {
          throw new Error("Cannot delete system role");
        }
        if (role.users.length > 0) {
          throw new Error("Cannot delete role with assigned users");
        }

        await this.prisma.role.delete({
          where: { id },
        });
        return true;
      } catch (error: any) {
        if (error.code === "P2025") {
          return false; // Record not found
        }
        throw error;
      }
    }, "deleteRole");
  }

  /**
   * Get role with permissions
   */
  async getRoleWithPermissions(roleId: string): Promise<
    | (Role & {
        permissions: Array<RolePermission & { permission: Permission }>;
      })
    | null
  > {
    this.logOperation("getRoleWithPermissions", { roleId });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.role.findUnique({
          where: { id: roleId },
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        }),
      "getRoleWithPermissions",
    );
  }
}
