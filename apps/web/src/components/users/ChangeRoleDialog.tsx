import { useState, useEffect } from "react";
import { Loader2, UserCog } from "lucide-react";
import { toast } from "sonner";
import { useRoles } from "@meditrack/hooks";
import type { UserRoleEnum } from "@meditrack/schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

interface ChangeRoleDialogProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  username: string;
  currentRole: UserRoleEnum;
  currentRoleId: string;
  onChangeRole: (
    userId: string,
    newRoleId: string,
    reason?: string,
  ) => Promise<void>;
}

/**
 * ChangeRoleDialog Component
 *
 * Dialog for changing a user's role with role selector and optional reason.
 * Follows the design patterns from UserActionMenu with green accent colors.
 *
 * Features:
 * - Role selector with all available roles
 * - Shows current role (pre-selected)
 * - Optional reason field (textarea)
 * - Cancel and Change Role buttons with proper variants
 * - Loading state during API call
 * - Success/error toast notifications
 * - Validation: Cannot change to same role
 * - Special error handling for "cannot change own role" and "last admin"
 */
export function ChangeRoleDialog({
  isOpen,
  onClose,
  userId,
  username,
  currentRole,
  currentRoleId,
  onChangeRole,
}: ChangeRoleDialogProps) {
  const [newRoleId, setNewRoleId] = useState<string>(currentRoleId);
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Fetch all roles
  const { data: roles, isLoading: isRolesLoading } = useRoles();

  // Reset newRoleId when dialog opens or currentRoleId changes
  useEffect(() => {
    if (isOpen) {
      setNewRoleId(currentRoleId);
    }
  }, [isOpen, currentRoleId]);

  const getNewRoleName = (): string => {
    if (!roles) return "";
    const role = roles.find((r) => r.id === newRoleId);
    return role?.displayName || "";
  };

  const getDescription = (): string => {
    const newRoleName = getNewRoleName();
    if (!newRoleName) {
      return `This will change ${username}'s role`;
    }
    return `This will change ${username}'s role from ${currentRole} to ${newRoleName}`;
  };

  const handleChangeRole = async () => {
    setIsLoading(true);
    try {
      await onChangeRole(userId, newRoleId, reason || undefined);
      const newRoleName = getNewRoleName();
      toast.success(`${username}'s role changed to ${newRoleName}`, {
        description: "Role updated successfully",
      });
      setReason("");
      setNewRoleId(currentRoleId);
      onClose();
    } catch (error) {
      // Handle specific error cases
      const errorMessage =
        error instanceof Error ? error.message : "An error occurred";

      if (errorMessage.includes("Cannot change your own role")) {
        toast.error("Cannot change your own role");
      } else if (
        errorMessage.includes("last admin") ||
        errorMessage.includes("at least one admin")
      ) {
        toast.error("Cannot demote last admin", {
          description: "At least one admin must remain",
        });
      } else {
        toast.error("Failed to change role", {
          description: errorMessage,
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setReason("");
      setNewRoleId(currentRoleId);
      onClose();
    }
  };

  // Check if role has changed
  const isRoleUnchanged = newRoleId === currentRoleId;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent
        className="bg-[#0d1014] border-border"
        showCloseButton={!isLoading}
      >
        <DialogHeader>
          <DialogTitle className="font-mono text-[10px] text-foreground">
            Change Role?
          </DialogTitle>
          <DialogDescription className="font-mono text-[10px] text-muted-foreground">
            {getDescription()}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="role" className="font-mono text-[10px]">
              Select Role
            </Label>
            <NativeSelect
              id="role"
              value={newRoleId}
              onChange={(e) => setNewRoleId(e.target.value)}
              disabled={isLoading || isRolesLoading}
              className="w-full font-mono text-[10px]"
            >
              {isRolesLoading ? (
                <option value="">Loading roles...</option>
              ) : roles && roles.length > 0 ? (
                roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.displayName}
                  </option>
                ))
              ) : (
                <option value="">No roles available</option>
              )}
            </NativeSelect>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason" className="font-mono text-[10px]">
              Reason (optional)
            </Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason for role change..."
              disabled={isLoading}
              className="font-mono text-[10px] min-h-20"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isLoading}
            className="font-mono text-[10px]"
          >
            Cancel
          </Button>
          <Button
            onClick={handleChangeRole}
            disabled={isLoading || isRolesLoading || isRoleUnchanged}
            className="font-mono text-[10px] bg-green-500 text-black hover:bg-green-600"
          >
            {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            <UserCog className="w-4 h-4 mr-2" />
            Change Role
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
