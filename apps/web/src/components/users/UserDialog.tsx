import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { UserForm } from "./UserForm";
import type { User } from "@meditrack/schema";

/**
 * UserDialog Component
 *
 * Modal dialog for creating/editing users.
 * Follows WebHarvest design system with shadcn/ui composable pattern.
 *
 * Features:
 * - Create new user
 * - Edit existing user
 * - Form validation
 * - Role assignment
 * - PIN management
 */

interface UserDialogProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
}

export function UserDialog({ isOpen, onClose, user }: UserDialogProps) {
  const isEditing = !!user;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-foreground font-display text-xl">
            {isEditing ? "Edit User" : "Create New User"}
          </DialogTitle>
        </DialogHeader>

        <UserForm user={user} onSuccess={onClose} onCancel={onClose} />
      </DialogContent>
    </Dialog>
  );
}
