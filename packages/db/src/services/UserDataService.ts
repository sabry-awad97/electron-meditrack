import type {
  User,
  StaffMember,
  Role,
  Branch,
  PhoneNumber,
} from "../../prisma/generated/client";
import { Prisma } from "../../prisma/generated/client";
import type { GetUsersFilters, UpdateUserData } from "@meditrack/schema";
import { BaseDataService } from "./BaseDataService";

/**
 * User with relations included (always populated in queries)
 */
export type UserWithRelations = User & {
  staff:
    | (StaffMember & {
        branch: Branch | null;
        phoneNumbers: PhoneNumber[];
      })
    | null;
  userRole: Role | null;
};

/**
 * User Data Access Service
 *
 * Handles all database operations for User entities
 */
export class UserDataService extends BaseDataService {
  /**
   * Get user by username
   */
  async getUserByUsername(username: string): Promise<UserWithRelations | null> {
    this.logOperation("getUserByUsername", { username });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.user.findUnique({
          where: { username },
          include: {
            staff: {
              include: {
                branch: true,
                phoneNumbers: true,
              },
            },
            userRole: true,
          },
        }),
      "getUserByUsername",
    );
  }

  /**
   * Get user by ID
   */
  async getUserById(id: string): Promise<UserWithRelations | null> {
    this.logOperation("getUserById", { id });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.user.findUnique({
          where: { id },
          include: {
            staff: {
              include: {
                branch: true,
                phoneNumbers: true,
              },
            },
            userRole: true,
          },
        }),
      "getUserById",
    );
  }

  /**
   * Update user login tracking
   */
  async updateLoginTracking(
    userId: string,
    data: {
      failedLoginAttempts: number;
      lockedUntil: Date | null;
      lastLogin: Date | null;
      lastLoginIp: string | null;
    },
  ): Promise<User> {
    this.logOperation("updateLoginTracking", { userId });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.user.update({
          where: { id: userId },
          data,
        }),
      "updateLoginTracking",
    );
  }

  /**
   * Increment failed login attempts
   */
  async incrementFailedAttempts(
    userId: string,
    shouldLock: boolean,
    lockoutDuration: number,
  ): Promise<User> {
    this.logOperation("incrementFailedAttempts", { userId, shouldLock });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.user.update({
          where: { id: userId },
          data: {
            failedLoginAttempts: { increment: 1 },
            lockedUntil: shouldLock
              ? new Date(Date.now() + lockoutDuration)
              : null,
          },
        }),
      "incrementFailedAttempts",
    );
  }

  /**
   * Reset failed login attempts
   */
  async resetFailedAttempts(
    userId: string,
    ipAddress: string | null,
  ): Promise<User> {
    this.logOperation("resetFailedAttempts", { userId });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.user.update({
          where: { id: userId },
          data: {
            failedLoginAttempts: 0,
            lockedUntil: null,
            lastLogin: new Date(),
            lastLoginIp: ipAddress,
          },
        }),
      "resetFailedAttempts",
    );
  }

  /**
   * Update user password
   */
  async updatePassword(
    userId: string,
    passwordHash: string,
    clearMustChangePassword = true,
  ): Promise<User> {
    this.logOperation("updatePassword", { userId });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.user.update({
          where: { id: userId },
          data: {
            passwordHash,
            mustChangePassword: clearMustChangePassword ? false : undefined,
            updatedAt: new Date(),
          },
        }),
      "updatePassword",
    );
  }

  /**
   * Update user PIN
   */
  async updatePin(userId: string, pinHash: string): Promise<User> {
    this.logOperation("updatePin", { userId });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.user.update({
          where: { id: userId },
          data: {
            pin: pinHash,
            updatedAt: new Date(),
          },
        }),
      "updatePin",
    );
  }

  /**
   * Get all users with PIN set (for quick switch)
   */
  async getUsersWithPin(): Promise<UserWithRelations[]> {
    this.logOperation("getUsersWithPin", {});

    return this.executeWithErrorHandling(
      () =>
        this.prisma.user.findMany({
          where: {
            pin: { not: null },
            isActive: true,
          },
          include: {
            staff: {
              include: {
                branch: true,
                phoneNumbers: true,
              },
            },
            userRole: true,
          },
        }),
      "getUsersWithPin",
    );
  }

  /**
   * Create a new user
   */
  async createUser(data: {
    username: string;
    passwordHash: string;
    pin: string | null;
    roleId: string;
    staffId: string;
    mustChangePassword: boolean;
    isActive: boolean;
    failedLoginAttempts: number;
    lockedUntil: Date | null;
    lastLoginIp: string | null;
  }): Promise<UserWithRelations> {
    this.logOperation("createUser", { username: data.username });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.user.create({
          data,
          include: {
            staff: {
              include: {
                branch: true,
                phoneNumbers: true,
              },
            },
            userRole: true,
          },
        }),
      "createUser",
    );
  }

  /**
   * Get users with optional filters
   */
  async getUsers(filters: GetUsersFilters): Promise<UserWithRelations[]> {
    this.logOperation("getUsers", { filters });

    const where: Prisma.UserWhereInput = {};

    if (filters.roleId) {
      where.roleId = filters.roleId;
    }

    if (filters.staffId) {
      where.staffId = filters.staffId;
    }

    if (filters.isActive !== null) {
      where.isActive = filters.isActive;
    }

    if (filters.search) {
      where.username = {
        contains: filters.search,
      };
    }

    return this.executeWithErrorHandling(
      () =>
        this.prisma.user.findMany({
          where,
          include: {
            staff: {
              include: {
                branch: true,
                phoneNumbers: true,
              },
            },
            userRole: true,
          },
          orderBy: { username: "asc" },
        }),
      "getUsers",
    );
  }

  /**
   * Update user
   */
  async updateUser(
    userId: string,
    data: UpdateUserData,
  ): Promise<UserWithRelations> {
    this.logOperation("updateUser", { userId });

    // Convert null to undefined for Prisma (Prisma doesn't accept null for optional fields)
    const updateData: {
      username?: string;
      roleId?: string;
      isActive?: boolean;
      mustChangePassword?: boolean;
    } = {};

    if (data.username !== null) {
      updateData.username = data.username;
    }
    if (data.roleId !== null) {
      updateData.roleId = data.roleId;
    }
    if (data.isActive !== null) {
      updateData.isActive = data.isActive;
    }
    if (data.mustChangePassword !== null) {
      updateData.mustChangePassword = data.mustChangePassword;
    }

    return this.executeWithErrorHandling(
      () =>
        this.prisma.user.update({
          where: { id: userId },
          data: {
            ...updateData,
            updatedAt: new Date(),
          },
          include: {
            staff: {
              include: {
                branch: true,
                phoneNumbers: true,
              },
            },
            userRole: true,
          },
        }),
      "updateUser",
    );
  }

  /**
   * Count users by role name
   */
  async countUsersByRole(
    roleName: string,
    filters?: { isActive?: boolean },
  ): Promise<number> {
    this.logOperation("countUsersByRole", { roleName, filters });

    const where: Prisma.UserWhereInput = {
      userRole: { name: roleName },
    };

    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    return this.executeWithErrorHandling(
      () =>
        this.prisma.user.count({
          where,
        }),
      "countUsersByRole",
    );
  }

  /**
   * Update staff member
   */
  async updateStaff(
    staffId: string,
    data: { branchId?: string | null },
  ): Promise<StaffMember> {
    this.logOperation("updateStaff", { staffId });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.staffMember.update({
          where: { id: staffId },
          data: {
            ...data,
            updatedAt: new Date(),
          },
        }),
      "updateStaff",
    );
  }
}
