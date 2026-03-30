import { os } from "@orpc/server";
import { Logger } from "@meditrack/logger";
import type { PermissionService } from "../services/PermissionService";
import type { AuditService } from "../services/AuditService";
import type { User } from "@meditrack/schema";
import type { Session } from "@meditrack/db";

/**
 * Context with authenticated user and session
 */
export interface AuthenticatedContext {
  user: User;
  session: Session;
  ipAddress: string | null;
  userAgent: string | null;
}

const logger = new Logger("requirePermission");

/**
 * Create a middleware that requires a specific permission
 *
 * @param permission - Permission required (e.g., "product:create")
 * @param permissionService - Permission service instance
 * @param auditService - Audit service instance
 */
export function requirePermission(
  permission: string,
  permissionService: PermissionService,
  auditService: AuditService,
) {
  return os
    .$context<AuthenticatedContext>()
    .middleware(async ({ context, next }) => {
      const { user, session, ipAddress, userAgent } = context;

      if (!user) {
        logger.warn("Permission check failed - no user in context", {
          permission,
        });
        throw new Error("Authentication required");
      }

      logger.debug("Checking permission", {
        userId: user.id,
        username: user.username,
        permission,
      });

      // Check if user has the required permission
      const hasPermission = await permissionService.hasPermission(
        user.id,
        permission,
      );

      if (!hasPermission) {
        logger.warn("Permission denied", {
          userId: user.id,
          username: user.username,
          permission,
          branchId: session?.branchId,
        });

        // Log permission denial
        await auditService.log({
          userId: user.id,
          username: user.username,
          branchId: session?.branchId || null,
          action: "PERMISSION_DENIED",
          resource: "permission",
          resourceId: permission,
          details: JSON.stringify({ requiredPermission: permission }),
          ipAddress,
          userAgent,
          success: false,
          errorMessage: `Permission denied: ${permission}`,
        });

        throw new Error(`Permission denied: ${permission}`);
      }

      logger.debug("Permission granted", {
        userId: user.id,
        username: user.username,
        permission,
      });

      return next();
    });
}
