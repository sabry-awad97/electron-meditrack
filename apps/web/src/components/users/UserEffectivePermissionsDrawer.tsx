import { useEffect } from "react";
import { X, Loader2, Shield, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerClose,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { MonoText } from "@/components/primitives";
import { useUserEffectivePermissions } from "@meditrack/hooks";

/**
 * UserEffectivePermissionsDrawer Component
 *
 * Displays user's effective permissions grouped by resource in a slide-in drawer.
 * Follows WebHarvest design system with industrial/utilitarian aesthetic.
 *
 * Features:
 * - Drawer slides from right (vaul)
 * - Role badge showing user's role
 * - Permission count badge
 * - Permissions grouped by resource (User Management, Sales, Inventory, Reports, System)
 * - Each permission shows name, description, and checkmark icon
 * - Empty and loading states
 */

interface UserEffectivePermissionsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  username: string;
}

/**
 * Permission resource groupings
 * Maps resource names to display categories
 */
const RESOURCE_GROUPS: Record<string, string[]> = {
  "User Management": ["user", "users", "roles"],
  Sales: ["sale", "sales", "customer", "customers"],
  Inventory: ["inventory", "product", "products", "batch", "location"],
  Reports: ["reports", "audit"],
  System: ["settings", "category", "unit", "company"],
};

/**
 * Permission descriptions
 * Maps permission names to human-readable descriptions
 */
const PERMISSION_DESCRIPTIONS: Record<string, string> = {
  "user:create": "Create new user accounts",
  "user:read": "View user information",
  "user:update": "Update user details",
  "user:delete": "Delete user accounts",
  "user:reset_password": "Reset user passwords",
  "user:view_activity": "View user activity logs",
  "user:view_sessions": "View active user sessions",
  "user:revoke_sessions": "Revoke user sessions",
  "user:lock": "Lock user accounts",
  "user:unlock": "Unlock user accounts",
  "user:force_password_change": "Force password changes",
  "user:reset_lockout": "Reset lockout counters",
  "user:archive": "Archive user accounts",
  "user:restore": "Restore archived accounts",
  "user:change_role": "Change user roles",
  "user:assign_branch": "Assign users to branches",
  "user:view_permissions": "View user permissions",
  "user:view_login_history": "View login history",
  "user:impersonate": "Impersonate user accounts",
  "users:create": "Create new user accounts",
  "users:read": "View user information",
  "users:update": "Update user details",
  "users:delete": "Delete user accounts",
  "roles:create": "Create new roles",
  "roles:read": "View role information",
  "roles:update": "Update role details",
  "roles:delete": "Delete roles",
  "sale:create": "Create new sales",
  "sale:read": "View sale information",
  "sale:update": "Update sale details",
  "sale:delete": "Delete sales",
  "sale:hold": "Hold sales transactions",
  "sale:void": "Void sales transactions",
  "sales:create": "Create new sales",
  "sales:read": "View sale information",
  "sales:update": "Update sale details",
  "sales:delete": "Delete sales",
  "customer:create": "Create new customers",
  "customer:read": "View customer information",
  "customer:update": "Update customer details",
  "customer:delete": "Delete customers",
  "customers:create": "Create new customers",
  "customers:read": "View customer information",
  "customers:update": "Update customer details",
  "customers:delete": "Delete customers",
  "inventory:create": "Create inventory records",
  "inventory:read": "View inventory information",
  "inventory:update": "Update inventory details",
  "inventory:delete": "Delete inventory records",
  "inventory:export": "Export inventory data",
  "product:create": "Create new products",
  "product:read": "View product information",
  "product:update": "Update product details",
  "product:delete": "Delete products",
  "products:create": "Create new products",
  "products:read": "View product information",
  "products:update": "Update product details",
  "products:delete": "Delete products",
  "location:create": "Create new locations",
  "location:read": "View location information",
  "location:update": "Update location details",
  "location:delete": "Delete locations",
  "reports:create": "Create new reports",
  "reports:read": "View reports",
  "reports:update": "Update reports",
  "reports:delete": "Delete reports",
  "audit:create": "Create audit logs",
  "audit:read": "View audit logs",
  "audit:update": "Update audit logs",
  "audit:delete": "Delete audit logs",
  "audit:export": "Export audit logs",
  "settings:create": "Create system settings",
  "settings:read": "View system settings",
  "settings:update": "Update system settings",
  "settings:delete": "Delete system settings",
  "category:create": "Create new categories",
  "category:read": "View category information",
  "category:update": "Update category details",
  "category:delete": "Delete categories",
  "unit:create": "Create new units",
  "unit:read": "View unit information",
  "unit:update": "Update unit details",
  "unit:delete": "Delete units",
  "company:create": "Create new companies",
  "company:read": "View company information",
  "company:update": "Update company details",
  "company:delete": "Delete companies",
};

/**
 * Group permissions by resource category
 */
function groupPermissionsByResource(
  permissions: string[],
): Record<string, string[]> {
  const grouped: Record<string, string[]> = {};

  // Initialize all groups
  Object.keys(RESOURCE_GROUPS).forEach((group) => {
    grouped[group] = [];
  });

  // Group permissions
  permissions.forEach((permission) => {
    const resource = permission.split(":")[0];

    // Find which group this resource belongs to
    for (const [groupName, resources] of Object.entries(RESOURCE_GROUPS)) {
      if (resources.includes(resource)) {
        grouped[groupName].push(permission);
        return;
      }
    }

    // If no group found, add to System
    grouped["System"].push(permission);
  });

  // Remove empty groups
  Object.keys(grouped).forEach((key) => {
    if (grouped[key].length === 0) {
      delete grouped[key];
    }
  });

  return grouped;
}

export function UserEffectivePermissionsDrawer({
  isOpen,
  onClose,
  userId,
  username,
}: UserEffectivePermissionsDrawerProps) {
  // Fetch user's effective permissions
  const { data, isLoading, error } = useUserEffectivePermissions(
    userId,
    isOpen,
  );

  const permissions = data?.permissions || [];
  const userRole = data?.role || "USER";
  const groupedPermissions = groupPermissionsByResource(permissions);

  // Show error toast when fetch fails
  useEffect(() => {
    if (error) {
      toast.error("Failed to load permissions", {
        description: error.message || "Please try again later",
      });
    }
  }, [error]);

  return (
    <Drawer open={isOpen} onOpenChange={onClose} direction="right">
      <DrawerContent
        className="fixed inset-y-0 right-0 h-full w-full sm:w-[600px] flex flex-col"
        style={{
          background: "var(--surface)",
          borderLeft: "1px solid var(--border-color)",
        }}
      >
        {/* Header - Fixed */}
        <DrawerHeader
          className="flex-none border-b px-6 py-4"
          style={{ borderColor: "var(--border-color)" }}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3">
                <DrawerTitle className="font-display text-lg text-(--text-primary)">
                  Effective Permissions - {username}
                </DrawerTitle>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className="font-mono text-[10px] h-5">
                  {userRole}
                </Badge>
                {!isLoading && (
                  <Badge
                    variant="outline"
                    className="font-mono text-[10px] h-5"
                  >
                    {permissions.length}{" "}
                    {permissions.length === 1 ? "permission" : "permissions"}
                  </Badge>
                )}
              </div>
            </div>
            <DrawerClose asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 text-(--text-muted)"
              >
                <X className="h-4 w-4" />
              </Button>
            </DrawerClose>
          </div>
        </DrawerHeader>

        {/* Content - Scrollable */}
        <div className="flex-1 min-h-0 flex flex-col">
          {isLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-(--accent-green)" />
            </div>
          ) : permissions.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8">
              <Shield className="w-12 h-12 mb-4 text-(--text-dim)" />
              <MonoText className="text-[12px] text-(--text-muted)">
                No permissions found for this user
              </MonoText>
              <MonoText className="text-[10px] mt-2 text-(--text-dim)">
                User has no assigned permissions
              </MonoText>
            </div>
          ) : (
            <ScrollArea className="flex-1">
              <div className="p-6 space-y-6">
                {Object.entries(groupedPermissions).map(
                  ([groupName, groupPermissions]) => (
                    <div key={groupName}>
                      {/* Group Header */}
                      <div
                        className="mb-3 pb-2 border-b"
                        style={{ borderColor: "var(--border-color)" }}
                      >
                        <MonoText
                          size="sm"
                          color="muted"
                          uppercase
                          className="text-[11px] tracking-[1.2px] font-semibold"
                        >
                          {groupName}
                        </MonoText>
                        <MonoText className="text-[9px] text-(--text-dim) mt-1">
                          {groupPermissions.length}{" "}
                          {groupPermissions.length === 1
                            ? "permission"
                            : "permissions"}
                        </MonoText>
                      </div>

                      {/* Permissions List */}
                      <div className="space-y-2">
                        {groupPermissions.map((permission) => (
                          <div
                            key={permission}
                            className="flex items-start gap-3 p-3 rounded-lg border"
                            style={{
                              borderColor: "var(--border-color)",
                              background: "var(--bg)",
                            }}
                          >
                            <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <div className="font-mono text-[11px] text-foreground">
                                {permission}
                              </div>
                              <div className="font-mono text-[10px] text-muted-foreground mt-1">
                                {PERMISSION_DESCRIPTIONS[permission] ||
                                  "No description available"}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ),
                )}
              </div>
            </ScrollArea>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
