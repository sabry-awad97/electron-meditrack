import * as React from "react";
import { usePermissions } from "@meditrack/hooks";
import { useAuthToken } from "@/hooks/useAuthToken";
import { cn } from "@/lib/utils";

/**
 * PermissionGuard Component
 *
 * Conditionally renders children based on user permissions.
 * Follows WebHarvest design system with composable pattern.
 *
 * Features:
 * - Single permission check
 * - Optional fallback content
 * - Zero visual footprint when hidden
 * - Type-safe permission strings
 *
 * @example
 * // Single permission
 * <PermissionGuard permission="product:create">
 *   <Button>Create Product</Button>
 * </PermissionGuard>
 *
 * @example
 * // With fallback
 * <PermissionGuard
 *   permission="sale:void"
 *   fallback={<Button disabled>Void Sale (No Permission)</Button>}
 * >
 *   <Button>Void Sale</Button>
 * </PermissionGuard>
 */

interface PermissionGuardProps {
  /**
   * Permission to check (e.g., "product:create")
   */
  permission: string;

  /**
   * Content to render when user has permission
   */
  children: React.ReactNode;

  /**
   * Optional content to render when user lacks permission
   * If not provided, nothing is rendered
   */
  fallback?: React.ReactNode;

  /**
   * Optional className for wrapper (only applied if fallback is used)
   */
  className?: string;
}

const PermissionGuard = React.forwardRef<HTMLDivElement, PermissionGuardProps>(
  ({ permission, children, fallback, className }, ref) => {
    const { token } = useAuthToken();
    const { hasPermission } = usePermissions(token || undefined);

    // Determine if user has required permission
    const hasAccess = React.useMemo(() => {
      return hasPermission(permission);
    }, [permission, hasPermission]);

    // Render children if user has access
    if (hasAccess) {
      return <>{children}</>;
    }

    // Render fallback if provided
    if (fallback) {
      return (
        <div ref={ref} className={cn(className)}>
          {fallback}
        </div>
      );
    }

    // Render nothing if no fallback
    return null;
  },
);

PermissionGuard.displayName = "PermissionGuard";

/**
 * PermissionBoundary Component
 *
 * Higher-level wrapper that shows a styled message when permission is denied.
 * Useful for entire sections or pages that require permissions.
 *
 * @example
 * <PermissionBoundary permission="user:read" feature="User Management">
 *   <UserManagementPage />
 * </PermissionBoundary>
 */

interface PermissionBoundaryProps extends PermissionGuardProps {
  /**
   * Feature name to display in denial message
   */
  feature?: string;
}

const PermissionBoundary = React.forwardRef<
  HTMLDivElement,
  PermissionBoundaryProps
>(({ feature = "this feature", children, ...guardProps }, ref) => {
  return (
    <PermissionGuard
      {...guardProps}
      fallback={
        <div
          ref={ref}
          className="flex flex-col items-center justify-center min-h-[400px] p-8 rounded-lg border"
          style={{
            background: "var(--surface)",
            borderColor: "var(--border-color)",
          }}
        >
          <div className="flex flex-col items-center gap-4 max-w-md text-center">
            {/* Lock Icon */}
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{
                background: "var(--surface2)",
                borderColor: "var(--border-color)",
              }}
            >
              <svg
                className="w-8 h-8"
                style={{ color: "var(--text-muted)" }}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>

            {/* Message */}
            <div className="flex flex-col gap-2">
              <h3
                className="text-lg font-semibold font-display"
                style={{ color: "var(--text-primary)" }}
              >
                Access Denied
              </h3>
              <p
                className="text-sm font-mono"
                style={{ color: "var(--text-muted)" }}
              >
                You don't have permission to access {feature}.
              </p>
            </div>

            {/* Required Permission */}
            {guardProps.permission && (
              <div
                className="px-3 py-1.5 rounded text-xs font-mono"
                style={{
                  background: "var(--surface2)",
                  color: "var(--text-dim)",
                }}
              >
                Required: {guardProps.permission}
              </div>
            )}
          </div>
        </div>
      }
    >
      {children}
    </PermissionGuard>
  );
});

PermissionBoundary.displayName = "PermissionBoundary";

export { PermissionGuard, PermissionBoundary };
export type { PermissionGuardProps, PermissionBoundaryProps };
