import type { Session } from "../../prisma/generated/client";
import { BaseDataService } from "./BaseDataService";

/**
 * Session Data Access Service
 *
 * Encapsulates all database operations for Session entities.
 * Manages user sessions for authentication.
 *
 * @note Placeholder implementation - Task T019
 */
export class SessionDataService extends BaseDataService {
  /**
   * Create new session
   */
  async createSession(
    data: Omit<Session, "id" | "createdAt">,
  ): Promise<Session> {
    this.logOperation("createSession", { userId: data.userId });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.session.create({
          data,
        }),
      "createSession",
    );
  }

  /**
   * Get session by token with user data
   */
  async getSessionByToken(token: string) {
    this.logOperation("getSessionByToken");

    return this.executeWithErrorHandling(
      () =>
        this.prisma.session.findUnique({
          where: { token },
          include: {
            user: {
              include: {
                userRole: true,
              },
            },
          },
        }),
      "getSessionByToken",
    );
  }

  /**
   * Get active sessions for user with branch data
   */
  async getActiveSessionsByUserId(userId: string) {
    this.logOperation("getActiveSessionsByUserId", { userId });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.session.findMany({
          where: {
            userId,
            isActive: true,
            expiresAt: { gt: new Date() },
          },
          include: {
            branch: true,
          },
          orderBy: { lastActivityAt: "desc" },
        }),
      "getActiveSessionsByUserId",
    );
  }

  /**
   * Update session activity
   */
  async updateSessionActivity(sessionId: string): Promise<Session | null> {
    this.logOperation("updateSessionActivity", { sessionId });

    return this.executeWithErrorHandling(async () => {
      try {
        return await this.prisma.session.update({
          where: { id: sessionId },
          data: { lastActivityAt: new Date() },
        });
      } catch (error: any) {
        if (error.code === "P2025") {
          return null; // Record not found
        }
        throw error;
      }
    }, "updateSessionActivity");
  }

  /**
   * Invalidate session (logout)
   */
  async invalidateSession(token: string): Promise<boolean> {
    this.logOperation("invalidateSession");

    return this.executeWithErrorHandling(async () => {
      try {
        await this.prisma.session.update({
          where: { token },
          data: { isActive: false },
        });
        return true;
      } catch (error: any) {
        if (error.code === "P2025") {
          return false; // Record not found
        }
        throw error;
      }
    }, "invalidateSession");
  }

  /**
   * Invalidate all sessions for user
   */
  async invalidateAllUserSessions(userId: string): Promise<number> {
    this.logOperation("invalidateAllUserSessions", { userId });

    return this.executeWithErrorHandling(async () => {
      const result = await this.prisma.session.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false },
      });
      return result.count;
    }, "invalidateAllUserSessions");
  }

  /**
   * Delete expired sessions (cleanup)
   */
  async deleteExpiredSessions(): Promise<number> {
    this.logOperation("deleteExpiredSessions");

    return this.executeWithErrorHandling(async () => {
      const result = await this.prisma.session.deleteMany({
        where: {
          expiresAt: { lt: new Date() },
        },
      });
      return result.count;
    }, "deleteExpiredSessions");
  }
}
