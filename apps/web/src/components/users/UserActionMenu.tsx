import {
  Activity,
  Archive,
  ArchiveRestore,
  Edit,
  FileText,
  History,
  Key,
  Lock,
  LogOut,
  Settings,
  Shield,
  ShieldAlert,
  ShoppingCart,
  Unlock,
  UserCog,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  useArchiveUser,
  useRestoreUser,
  useLockUser,
  useAssignBranch,
  useChangeRole,
} from "@meditrack/hooks";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import { UserActivityLogDrawer } from "./UserActivityLogDrawer";
import { UserActiveSessionsDrawer } from "./UserActiveSessionsDrawer";
import { UserLoginHistoryDrawer } from "./UserLoginHistoryDrawer";
import { UserHeldTransactionsDrawer } from "./UserHeldTransactionsDrawer";
import { UserEffectivePermissionsDrawer } from "./UserEffectivePermissionsDrawer";
import { RevokeSessionsDialog } from "./RevokeSessionsDialog";
import { UnlockAccountDialog } from "./UnlockAccountDialog";
import { LockAccountDialog } from "./LockAccountDialog";
import { UserArchiveDialog } from "./UserArchiveDialog";
import { UserRestoreDialog } from "./UserRestoreDialog";
import { ForcePasswordChangeDialog } from "./ForcePasswordChangeDialog";
import { ChangeRoleDialog } from "./ChangeRoleDialog";
import { TransferOwnershipDialog } from "../transactions/TransferOwnershipDialog";
import type { User } from "@meditrack/schema";
import {
  useUserHeldTransactions,
  useForcePasswordChange,
} from "@meditrack/hooks";

interface UserActionMenuProps {
  user: User;
  onResetPassword: (userId: string) => Promise<void>;
  onRevokeSessions: (
    userId: string,
    reason?: string,
  ) => Promise<{ count: number }>;
  onEditUser: (user: User) => void;
  onUnlockAccount: (userId: string) => Promise<void>;
}

/**
 * UserActionMenu Component
 *
 * Grouped action menu with nested submenus for user management actions.
 * Organizes 15+ actions into logical groups to prevent clutter.
 *
 * Features:
 * - 3 grouped submenus (Activity & Audit, Security, Administrative)
 * - Top-level quick action (Edit User)
 * - Bottom danger zone (Archive User)
 * - Permission-based visibility (items hidden if user lacks permission)
 * - Placeholder actions show "Feature coming soon" toast
 */
export function UserActionMenu({
  user,
  onEditUser,
  onResetPassword,
  onRevokeSessions,
  onUnlockAccount,
}: UserActionMenuProps) {
  const [isActivityLogOpen, setIsActivityLogOpen] = useState(false);
  const [isActiveSessionsOpen, setIsActiveSessionsOpen] = useState(false);
  const [isLoginHistoryOpen, setIsLoginHistoryOpen] = useState(false);
  const [isHeldTransactionsOpen, setIsHeldTransactionsOpen] = useState(false);
  const [isPermissionsOpen, setIsPermissionsOpen] = useState(false);
  const [isRevokeSessionsOpen, setIsRevokeSessionsOpen] = useState(false);
  const [isUnlockDialogOpen, setIsUnlockDialogOpen] = useState(false);
  const [isLockDialogOpen, setIsLockDialogOpen] = useState(false);
  const [isArchiveDialogOpen, setIsArchiveDialogOpen] = useState(false);
  const [isRestoreDialogOpen, setIsRestoreDialogOpen] = useState(false);
  const [isTransferOwnershipOpen, setIsTransferOwnershipOpen] = useState(false);
  const [isForcePasswordChangeOpen, setIsForcePasswordChangeOpen] =
    useState(false);
  const [isAssignBranchOpen, setIsAssignBranchOpen] = useState(false);
  const [isChangeRoleOpen, setIsChangeRoleOpen] = useState(false);

  const archiveUser = useArchiveUser();
  const restoreUser = useRestoreUser();
  const forcePasswordChange = useForcePasswordChange();
  const lockUser = useLockUser();
  const assignBranch = useAssignBranch();
  const changeRole = useChangeRole();

  // Fetch user's held transactions to check if menu item should be visible
  const { data: heldTransactionsData } = useUserHeldTransactions(user.id);

  const handlePlaceholderAction = (actionName: string) => {
    toast.info("Feature coming soon", {
      description: `${actionName} will be available in the next release`,
    });
  };

  const handleArchiveUser = async (userId: string, reason?: string) => {
    await archiveUser.mutateAsync({ userId, reason: reason ?? null });
  };

  const handleRestoreUser = async (userId: string, reason?: string) => {
    await restoreUser.mutateAsync({ userId, reason: reason ?? null });
  };

  const handleForcePasswordChange = async (userId: string, reason?: string) => {
    await forcePasswordChange.mutateAsync({ userId, reason: reason ?? null });
  };

  const handleLockAccount = async (
    userId: string,
    durationHours: number | null,
    reason?: string,
  ) => {
    await lockUser.mutateAsync({
      userId,
      durationHours,
      reason: reason ?? null,
    });
  };

  const handleAssignBranch = async (
    userId: string,
    branchId: string,
    reason?: string,
  ) => {
    await assignBranch.mutateAsync({
      userId,
      newBranchId: branchId,
      reason: reason ?? null,
    });
  };

  const handleChangeRole = async (
    userId: string,
    newRoleId: string,
    reason?: string,
  ) => {
    await changeRole.mutateAsync({
      userId,
      newRoleId,
      reason: reason ?? null,
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground hover:bg-[rgba(0,229,160,0.1)] data-[state=open]:bg-[rgba(0,229,160,0.1)] data-[state=open]:text-green-500"
          >
            <span className="text-[16px] leading-none">⋮</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-56 bg-[#0d1014] border-border"
        >
          {/* Top-level quick action: Edit User */}
          <PermissionGuard permission="user:update">
            <DropdownMenuItem
              onClick={() => onEditUser(user)}
              className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit User
            </DropdownMenuItem>
          </PermissionGuard>

          <DropdownMenuSeparator className="bg-border" />

          {/* 📊 Activity & Audit Submenu */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500">
              <Activity className="w-4 h-4 mr-2" />
              Activity & Audit
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="bg-[#0d1014] border-border">
              <PermissionGuard permission="user:view_activity">
                <DropdownMenuItem
                  onClick={() => setIsActivityLogOpen(true)}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  View Activity Log
                </DropdownMenuItem>
              </PermissionGuard>

              <PermissionGuard permission="user:view_sessions">
                <DropdownMenuItem
                  onClick={() => setIsActiveSessionsOpen(true)}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <Users className="w-4 h-4 mr-2" />
                  View Active Sessions
                </DropdownMenuItem>
              </PermissionGuard>

              <PermissionGuard permission="user:view_login_history">
                <DropdownMenuItem
                  onClick={() => setIsLoginHistoryOpen(true)}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <History className="w-4 h-4 mr-2" />
                  View Login History
                </DropdownMenuItem>
              </PermissionGuard>

              <PermissionGuard permission="user:view_activity">
                <DropdownMenuItem
                  onClick={() => setIsHeldTransactionsOpen(true)}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <ShoppingCart className="w-4 h-4 mr-2" />
                  View Held Transactions
                </DropdownMenuItem>
              </PermissionGuard>
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          {/* 🔐 Security Submenu */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500">
              <Shield className="w-4 h-4 mr-2" />
              Security
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="bg-[#0d1014] border-border">
              <PermissionGuard permission="user:reset_password">
                <DropdownMenuItem
                  onClick={() => onResetPassword(user.id)}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <Key className="w-4 h-4 mr-2" />
                  Reset Password
                </DropdownMenuItem>
              </PermissionGuard>

              <PermissionGuard permission="user:lock">
                <DropdownMenuItem
                  onClick={() => setIsLockDialogOpen(true)}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <Lock className="w-4 h-4 mr-2" />
                  Lock Account
                </DropdownMenuItem>
              </PermissionGuard>

              <PermissionGuard permission="user:unlock">
                <DropdownMenuItem
                  onClick={() => setIsUnlockDialogOpen(true)}
                  disabled={
                    !user.lockedUntil ||
                    new Date(user.lockedUntil) <= new Date()
                  }
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <Unlock className="w-4 h-4 mr-2" />
                  Unlock Account
                </DropdownMenuItem>
              </PermissionGuard>

              <PermissionGuard permission="user:revoke_sessions">
                <DropdownMenuItem
                  onClick={() => setIsRevokeSessionsOpen(true)}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Revoke All Sessions
                </DropdownMenuItem>
              </PermissionGuard>

              <PermissionGuard permission="user:force_password_change">
                <DropdownMenuItem
                  onClick={() => setIsForcePasswordChangeOpen(true)}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <Key className="w-4 h-4 mr-2" />
                  Force Password Change
                </DropdownMenuItem>
              </PermissionGuard>
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          {/* 🛠️ Administrative Submenu */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500">
              <Settings className="w-4 h-4 mr-2" />
              Administrative
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="bg-[#0d1014] border-border">
              <PermissionGuard permission="user:change_role">
                <DropdownMenuItem
                  onClick={() => setIsChangeRoleOpen(true)}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <UserCog className="w-4 h-4 mr-2" />
                  Change Role
                </DropdownMenuItem>
              </PermissionGuard>

              <PermissionGuard permission="user:assign_branch">
                <DropdownMenuItem
                  onClick={() => setIsAssignBranchOpen(true)}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <Users className="w-4 h-4 mr-2" />
                  Assign to Branch
                </DropdownMenuItem>
              </PermissionGuard>

              <PermissionGuard permission="user:view_permissions">
                <DropdownMenuItem
                  onClick={() => setIsPermissionsOpen(true)}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <ShieldAlert className="w-4 h-4 mr-2" />
                  View Permissions
                </DropdownMenuItem>
              </PermissionGuard>

              {/* Only show Transfer Ownership if user has held transactions */}
              {heldTransactionsData && heldTransactionsData.total > 0 && (
                <PermissionGuard permission="user:impersonate">
                  <DropdownMenuItem
                    onClick={() => setIsTransferOwnershipOpen(true)}
                    className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                  >
                    <UserCog className="w-4 h-4 mr-2" />
                    Transfer Ownership
                  </DropdownMenuItem>
                </PermissionGuard>
              )}
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          {/* Bottom danger zone: Archive User or Restore User */}
          <DropdownMenuSeparator className="bg-border" />
          {user.isActive ? (
            <PermissionGuard permission="user:archive">
              <DropdownMenuItem
                onClick={() => setIsArchiveDialogOpen(true)}
                className="font-mono text-[10px] cursor-pointer focus:bg-red-500/10 focus:text-red-500 text-red-500"
              >
                <Archive className="w-4 h-4 mr-2" />
                Archive User
              </DropdownMenuItem>
            </PermissionGuard>
          ) : (
            <PermissionGuard permission="user:restore">
              <DropdownMenuItem
                onClick={() => setIsRestoreDialogOpen(true)}
                className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
              >
                <ArchiveRestore className="w-4 h-4 mr-2" />
                Restore User
              </DropdownMenuItem>
            </PermissionGuard>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Activity Log Drawer */}
      <UserActivityLogDrawer
        isOpen={isActivityLogOpen}
        onClose={() => setIsActivityLogOpen(false)}
        userId={user.id}
        username={user.username}
      />

      {/* Active Sessions Drawer */}
      <UserActiveSessionsDrawer
        isOpen={isActiveSessionsOpen}
        onClose={() => setIsActiveSessionsOpen(false)}
        userId={user.id}
        username={user.username}
      />

      {/* Login History Drawer */}
      <UserLoginHistoryDrawer
        isOpen={isLoginHistoryOpen}
        onClose={() => setIsLoginHistoryOpen(false)}
        userId={user.id}
        username={user.username}
      />

      {/* Held Transactions Drawer */}
      <UserHeldTransactionsDrawer
        isOpen={isHeldTransactionsOpen}
        onClose={() => setIsHeldTransactionsOpen(false)}
        userId={user.id}
        username={user.username}
      />

      {/* Effective Permissions Drawer */}
      <UserEffectivePermissionsDrawer
        isOpen={isPermissionsOpen}
        onClose={() => setIsPermissionsOpen(false)}
        userId={user.id}
        username={user.username}
      />

      {/* Revoke Sessions Dialog */}
      <RevokeSessionsDialog
        isOpen={isRevokeSessionsOpen}
        onClose={() => setIsRevokeSessionsOpen(false)}
        userId={user.id}
        username={user.username}
        onRevoke={onRevokeSessions}
      />

      {/* Unlock Account Dialog */}
      <UnlockAccountDialog
        isOpen={isUnlockDialogOpen}
        onClose={() => setIsUnlockDialogOpen(false)}
        userId={user.id}
        username={user.username}
        onUnlock={onUnlockAccount}
      />

      {/* Lock Account Dialog */}
      <LockAccountDialog
        isOpen={isLockDialogOpen}
        onClose={() => setIsLockDialogOpen(false)}
        userId={user.id}
        username={user.username}
        onLock={handleLockAccount}
      />

      {/* Archive User Dialog */}
      <UserArchiveDialog
        isOpen={isArchiveDialogOpen}
        onClose={() => setIsArchiveDialogOpen(false)}
        userId={user.id}
        username={user.username}
        onArchive={handleArchiveUser}
      />

      {/* Restore User Dialog */}
      <UserRestoreDialog
        isOpen={isRestoreDialogOpen}
        onClose={() => setIsRestoreDialogOpen(false)}
        userId={user.id}
        username={user.username}
        onRestore={handleRestoreUser}
      />

      {/* Force Password Change Dialog */}
      <ForcePasswordChangeDialog
        isOpen={isForcePasswordChangeOpen}
        onClose={() => setIsForcePasswordChangeOpen(false)}
        userId={user.id}
        username={user.username}
        onForcePasswordChange={handleForcePasswordChange}
      />

      {/* Change Role Dialog */}
      <ChangeRoleDialog
        isOpen={isChangeRoleOpen}
        onClose={() => setIsChangeRoleOpen(false)}
        userId={user.id}
        username={user.username}
        currentRole={user.role}
        currentRoleId={user.roleId}
        onChangeRole={handleChangeRole}
      />

      {/* Transfer Ownership Dialog */}
      {heldTransactionsData &&
        heldTransactionsData.total > 0 &&
        user.staff?.branchId && (
          <TransferOwnershipDialog
            isOpen={isTransferOwnershipOpen}
            onClose={() => setIsTransferOwnershipOpen(false)}
            sourceUser={{
              id: user.id,
              username: user.username,
            }}
            transactions={heldTransactionsData.transactions}
            branchId={user.staff.branchId}
          />
        )}
    </>
  );
}
