import * as React from "react";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, PageHeaderAction } from "@/components/layout";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import { UserList } from "./UserList";
import { UserDialog } from "./UserDialog";
import type { User } from "@meditrack/schema";

/**
 * UserManagement Component
 *
 * Main container for user management interface.
 * Follows WebHarvest design system with professional layout.
 *
 * Features:
 * - User list with search/filter
 * - Create/edit user dialog
 * - Role-based access control
 * - Professional flex-based layout
 */

export function UserManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const handleCreateUser = () => {
    setSelectedUser(null);
    setIsDialogOpen(true);
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setSelectedUser(null);
  };

  return (
    <>
      {/* Page Header */}
      <PageHeader
        title="User Management"
        subtitle="Manage user accounts, roles, and permissions"
        actions={
          <PermissionGuard permission="user:create">
            <PageHeaderAction variant="default" onClick={handleCreateUser}>
              <Plus className="w-4 h-4 mr-2" />
              Add User
            </PageHeaderAction>
          </PermissionGuard>
        }
      />

      {/* Search Bar */}
      <div className="px-6 py-4 border-b border-border">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search users by name, username, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-background border-border h-8 font-mono text-[11px]"
          />
        </div>
      </div>

      {/* User List */}
      <div className="flex-1 min-h-0 overflow-auto">
        <UserList searchQuery={searchQuery} onEditUser={handleEditUser} />
      </div>

      {/* User Dialog */}
      <UserDialog
        isOpen={isDialogOpen}
        onClose={handleCloseDialog}
        user={selectedUser}
      />
    </>
  );
}
