import { useState } from "react";
import { Shield } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { MonoText, StatusBadge } from "@/components/primitives";
import { UserActionMenu } from "./UserActionMenu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  useUsers,
  useResetUserPassword,
  useRevokeAllSessions,
  useResetFailedAttempts,
  useArchiveUser,
  useRestoreUser,
  useAuth,
} from "@meditrack/hooks";
import { generateSecurePassword } from "@/lib/password";
import { PasswordResetDialog } from "./PasswordResetDialog";
import type { User } from "@meditrack/schema";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";

/**
 * UserList Component
 *
 * Displays users in a professional TanStack Table.
 * Follows WebHarvest design system and CartTable patterns.
 *
 * Features:
 * - TanStack Table with proper column definitions
 * - Searchable/filterable user list
 * - Role badges with color coding
 * - Action menu (edit, delete, reset password)
 * - Status indicators (active/inactive, locked)
 * - Professional table layout with ScrollArea
 * - Alternating row colors
 * - MonoText headers with uppercase styling
 */

interface UserListProps {
  searchQuery: string;
  onEditUser: (user: User) => void;
}

export function UserList({ searchQuery, onEditUser }: UserListProps) {
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [resetPasswordResult, setResetPasswordResult] = useState<{
    userId: string;
    username: string;
    password: string;
  } | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [toggleDialogState, setToggleDialogState] = useState<{
    user: User;
    action: "enable" | "disable";
  } | null>(null);

  // Fetch users using the hook
  const { data: users = [], isLoading } = useUsers({
    isActive: showArchived ? null : true,
    roleId: null,
    staffId: null,
    search: null,
  });

  const { user: currentUser } = useAuth();
  const resetPassword = useResetUserPassword();
  const revokeAllSessions = useRevokeAllSessions();
  const resetFailedAttempts = useResetFailedAttempts();
  const archiveUser = useArchiveUser();
  const restoreUser = useRestoreUser();

  const filteredUsers = users.filter((user) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const fullName = user.staff
      ? `${user.staff.firstName} ${user.staff.lastName}`
      : "";
    return (
      user.username.toLowerCase().includes(query) ||
      user.staff?.email?.toLowerCase().includes(query) ||
      fullName.toLowerCase().includes(query)
    );
  });

  const handleDelete = async (userId: string) => {
    // TODO: Implement delete user mutation
    console.log("Delete user:", userId);
    setDeleteUserId(null);
  };

  const handleResetPassword = async (userId: string) => {
    try {
      // Generate cryptographically secure temporary password
      const temporaryPassword = generateSecurePassword();

      await resetPassword.mutateAsync({
        userId,
        newPassword: temporaryPassword,
      });

      // Find user details for display
      const user = users.find((u) => u.id === userId);
      const username = user?.username || "Unknown";

      // Show password in dialog instead of alert
      setResetPasswordResult({
        userId,
        username,
        password: temporaryPassword,
      });

      // Show success toast
      toast.success("Password reset successfully", {
        description: `Temporary password generated for @${username}`,
      });
    } catch (error) {
      console.error("Failed to reset password:", error);
      toast.error("Failed to reset password", {
        description:
          "An error occurred while resetting the password. Please try again.",
      });
    }
  };

  const handleRevokeSessions = async (userId: string, reason?: string) => {
    try {
      const result = await revokeAllSessions.mutateAsync({
        userId,
        reason: reason ?? null,
      });

      return { count: result.count };
    } catch (error) {
      console.error("Failed to revoke sessions:", error);
      throw error;
    }
  };

  const handleUnlockAccount = async (userId: string) => {
    try {
      await resetFailedAttempts.mutateAsync({ userId });
    } catch (error) {
      console.error("Failed to unlock account:", error);
      throw error;
    }
  };

  // Helper to check if user is the last admin
  const isLastAdmin = (user: User): boolean => {
    const adminUsers = users.filter(
      (u) => u.isActive && u.userRole?.name === "Admin",
    );
    return adminUsers.length === 1 && user.userRole?.name === "Admin";
  };

  // Helper to check if toggle should be disabled
  const isToggleDisabled = (user: User): boolean => {
    // Disable for current user
    if (currentUser && user.id === currentUser.id) {
      return true;
    }
    // Disable for last admin user
    if (user.isActive && isLastAdmin(user)) {
      return true;
    }
    return false;
  };

  // Handle toggle click - opens confirmation dialog
  const handleToggleClick = (user: User) => {
    if (isToggleDisabled(user)) {
      return;
    }
    setToggleDialogState({
      user,
      action: user.isActive ? "disable" : "enable",
    });
  };

  // Handle toggle confirmation
  const handleToggleConfirm = async () => {
    if (!toggleDialogState) return;

    const { user, action } = toggleDialogState;

    try {
      if (action === "disable") {
        await archiveUser.mutateAsync({ userId: user.id, reason: null });
        toast.success(`${user.username} has been disabled`, {
          description: "User account deactivated and sessions revoked",
        });
      } else {
        await restoreUser.mutateAsync({ userId: user.id, reason: null });
        toast.success(`${user.username} has been enabled`, {
          description: "User account reactivated successfully",
        });
      }
      setToggleDialogState(null);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to update user status";
      toast.error(`Failed to ${action} user`, {
        description: errorMessage,
      });
    }
  };

  // Define columns following CartTable pattern
  const columns: ColumnDef<User>[] = [
    {
      id: "user",
      header: () => (
        <div className="text-left">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            User
          </MonoText>
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground text-sm">
            {row.original.staff
              ? `${row.original.staff.firstName} ${row.original.staff.lastName}`
              : "Unknown"}
          </span>
          <MonoText className="text-[10px] text-muted-foreground">
            @{row.original.username}
          </MonoText>
        </div>
      ),
    },
    {
      id: "role",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Role
          </MonoText>
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex justify-center">
          <Badge
            variant={
              row.original.userRole?.name === "Admin"
                ? "default"
                : row.original.userRole?.name === "Manager"
                  ? "secondary"
                  : "outline"
            }
            className="font-mono text-[10px]"
          >
            {row.original.userRole?.displayName || "No Role"}
          </Badge>
        </div>
      ),
    },
    {
      id: "active",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Active
          </MonoText>
        </div>
      ),
      cell: ({ row }) => {
        const user = row.original;
        const disabled = isToggleDisabled(user);
        return (
          <div className="flex justify-center">
            <Switch
              checked={user.isActive}
              onCheckedChange={() => handleToggleClick(user)}
              disabled={disabled}
              size="sm"
              className={
                user.isActive
                  ? "data-checked:bg-primary"
                  : "data-unchecked:bg-muted"
              }
            />
          </div>
        );
      },
    },
    {
      id: "email",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Email
          </MonoText>
        </div>
      ),
      cell: ({ row }) => (
        <MonoText size="xs" className="text-[10px] text-center">
          {row.original.staff?.email || "—"}
        </MonoText>
      ),
    },
    {
      id: "phone",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Phone
          </MonoText>
        </div>
      ),
      cell: ({ row }) => {
        const phoneNumbers = row.original.staff?.phoneNumbers;
        const primaryPhone = phoneNumbers?.find(
          (p) => p.isPrimary && p.isActive,
        );
        const anyActivePhone = phoneNumbers?.find((p) => p.isActive);
        const displayPhone = primaryPhone || anyActivePhone;

        return (
          <MonoText size="xs" className="text-[10px] text-center font-mono">
            {displayPhone?.number || "—"}
          </MonoText>
        );
      },
    },
    {
      id: "branch",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Branch
          </MonoText>
        </div>
      ),
      cell: ({ row }) => (
        <MonoText size="xs" className="text-[10px] text-center">
          {row.original.staff?.branch?.name || "No Branch"}
        </MonoText>
      ),
    },
    {
      id: "status",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Status
          </MonoText>
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex flex-col gap-1 items-center">
          <StatusBadge status={row.original.isActive ? "running" : "idle"}>
            {row.original.isActive ? "Active" : "Inactive"}
          </StatusBadge>
          {row.original.lockedUntil &&
            new Date(row.original.lockedUntil) > new Date() && (
              <StatusBadge status="error">Locked</StatusBadge>
            )}
          {row.original.mustChangePassword && (
            <StatusBadge status="idle">Must Change Password</StatusBadge>
          )}
        </div>
      ),
    },
    {
      id: "lastLogin",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Last Login
          </MonoText>
        </div>
      ),
      cell: ({ row }) => {
        if (!row.original.lastLogin) {
          return (
            <MonoText
              size="xs"
              className="text-[10px] text-center text-muted-foreground"
            >
              Never
            </MonoText>
          );
        }

        return (
          <div className="flex flex-col items-center">
            <MonoText size="xs" className="text-[10px] text-foreground">
              {new Date(row.original.lastLogin).toLocaleDateString()}
            </MonoText>
            <MonoText size="xs" className="text-[10px] text-muted-foreground">
              {new Date(row.original.lastLogin).toLocaleTimeString()}
            </MonoText>
          </div>
        );
      },
    },
    {
      id: "actions",
      header: () => null,
      cell: ({ row }) => (
        <UserActionMenu
          user={row.original}
          onEditUser={onEditUser}
          onResetPassword={handleResetPassword}
          onRevokeSessions={handleRevokeSessions}
          onUnlockAccount={handleUnlockAccount}
        />
      ),
    },
  ];

  const table = useReactTable({
    data: filteredUsers,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <MonoText size="xs" color="muted" className="text-[11px]">
          Loading users...
        </MonoText>
      </div>
    );
  }

  if (filteredUsers.length === 0) {
    return (
      <Empty className="border-0">
        <EmptyHeader>
          <EmptyMedia>
            <Shield className="w-12 h-12 text-muted-foreground" />
          </EmptyMedia>
          <EmptyTitle>
            <MonoText size="xs" className="text-[11px]">
              No users found
            </MonoText>
          </EmptyTitle>
          <EmptyDescription>
            <MonoText size="xs" color="muted" className="text-[9px]">
              {searchQuery
                ? "Try adjusting your search query"
                : "Get started by creating your first user"}
            </MonoText>
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <>
      <div className="flex items-center gap-2 mb-4">
        <Checkbox
          id="show-archived"
          checked={showArchived}
          onCheckedChange={(checked) => setShowArchived(checked === true)}
        />
        <Label
          htmlFor="show-archived"
          className="font-mono text-[10px] cursor-pointer"
        >
          Show Archived Users
        </Label>
      </div>

      <div className="rounded-md border border-border flex flex-col flex-1 min-h-0 min-w-0">
        <ScrollArea className="flex-1 w-full">
          <div className="min-w-max w-full">
            <table className="w-full">
              <thead className="bg-card border-b border-border sticky top-0 z-10">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      return (
                        <th
                          key={header.id}
                          className="px-3 py-2 font-normal whitespace-nowrap"
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => {
                  return (
                    <tr
                      key={row.id}
                      className="border-b border-border last:border-0 hover:bg-green-500/5 transition-colors"
                    >
                      {row.getVisibleCells().map((cell) => {
                        return (
                          <td
                            key={cell.id}
                            className="px-3 py-2.5 whitespace-nowrap"
                          >
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext(),
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <ScrollBar orientation="vertical" />
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={!!deleteUserId}
        onOpenChange={() => setDeleteUserId(null)}
      >
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">
              Delete User
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              Are you sure you want to delete this user? This action cannot be
              undone. All associated sessions and data will be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteUserId && handleDelete(deleteUserId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Password Reset Success Dialog */}
      {resetPasswordResult && (
        <PasswordResetDialog
          isOpen={!!resetPasswordResult}
          onClose={() => setResetPasswordResult(null)}
          username={resetPasswordResult.username}
          password={resetPasswordResult.password}
        />
      )}

      {/* Toggle Confirmation Dialog */}
      <Dialog
        open={!!toggleDialogState}
        onOpenChange={() => setToggleDialogState(null)}
      >
        <DialogContent className="bg-[#0d1014] border-border">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">
              {toggleDialogState?.action === "disable"
                ? "Disable User?"
                : "Enable User?"}
            </DialogTitle>
            <DialogDescription className="font-mono text-[10px]">
              {toggleDialogState?.action === "disable" ? (
                <>
                  This will deactivate{" "}
                  <span className="text-foreground font-medium">
                    {toggleDialogState.user.username}
                  </span>{" "}
                  and revoke all active sessions.
                </>
              ) : (
                <>
                  This will reactivate{" "}
                  <span className="text-foreground font-medium">
                    {toggleDialogState?.user.username}
                  </span>
                  's account.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setToggleDialogState(null)}
              className="font-mono text-[10px]"
            >
              Cancel
            </Button>
            <Button
              variant={
                toggleDialogState?.action === "disable"
                  ? "destructive"
                  : "default"
              }
              onClick={handleToggleConfirm}
              className="font-mono text-[10px]"
            >
              {toggleDialogState?.action === "disable" ? "Disable" : "Enable"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
