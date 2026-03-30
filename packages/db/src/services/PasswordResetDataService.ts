import type { PasswordResetToken } from "../../prisma/generated/client";
import { BaseDataService } from "./BaseDataService";
import type { DatabaseConnection } from "./DatabaseConnection";

/**
 * PasswordResetDataService
 * Handles password reset token CRUD operations
 */
export class PasswordResetDataService extends BaseDataService {
  constructor(connection: DatabaseConnection) {
    super(connection);
  }

  /**
   * Create a new password reset token
   */
  async create(data: {
    userId: string;
    token: string;
    expiresAt: Date;
  }): Promise<PasswordResetToken> {
    return this.executeWithErrorHandling(async () => {
      return this.prisma.passwordResetToken.create({
        data: {
          userId: data.userId,
          token: data.token,
          expiresAt: data.expiresAt,
        },
      });
    }, "PasswordResetDataService.create");
  }

  /**
   * Find token by token string
   */
  async findByToken(token: string): Promise<PasswordResetToken | null> {
    return this.executeWithErrorHandling(async () => {
      return this.prisma.passwordResetToken.findUnique({
        where: { token },
        include: { user: true },
      });
    }, "PasswordResetDataService.findByToken");
  }

  /**
   * Find all tokens for a user
   */
  async findByUserId(userId: string): Promise<PasswordResetToken[]> {
    return this.executeWithErrorHandling(async () => {
      return this.prisma.passwordResetToken.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
      });
    }, "PasswordResetDataService.findByUserId");
  }

  /**
   * Find unused (valid) tokens for a user
   */
  async findUnusedByUserId(userId: string): Promise<PasswordResetToken[]> {
    return this.executeWithErrorHandling(async () => {
      return this.prisma.passwordResetToken.findMany({
        where: {
          userId,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: "desc" },
      });
    }, "PasswordResetDataService.findUnusedByUserId");
  }

  /**
   * Mark token as used
   */
  async markAsUsed(id: string): Promise<PasswordResetToken> {
    return this.executeWithErrorHandling(async () => {
      return this.prisma.passwordResetToken.update({
        where: { id },
        data: { usedAt: new Date() },
      });
    }, "PasswordResetDataService.markAsUsed");
  }

  /**
   * Delete expired tokens (cleanup job)
   */
  async deleteExpired(): Promise<number> {
    return this.executeWithErrorHandling(async () => {
      const result = await this.prisma.passwordResetToken.deleteMany({
        where: {
          expiresAt: { lt: new Date() },
        },
      });
      return result.count;
    }, "PasswordResetDataService.deleteExpired");
  }

  /**
   * Invalidate all tokens for a user
   */
  async invalidateAllForUser(userId: string): Promise<number> {
    return this.executeWithErrorHandling(async () => {
      const result = await this.prisma.passwordResetToken.updateMany({
        where: {
          userId,
          usedAt: null,
        },
        data: {
          usedAt: new Date(),
        },
      });
      return result.count;
    }, "PasswordResetDataService.invalidateAllForUser");
  }
}
