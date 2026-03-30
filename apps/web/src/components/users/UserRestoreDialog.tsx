import { useState } from "react";
import { toast } from "sonner";
import { ArchiveRestore, Loader2 } from "lucide-react";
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

interface UserRestoreDialogProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  username: string;
  onRestore: (userId: string, reason?: string) => Promise<void>;
}

/**
 * UserRestoreDialog Component
 *
 * Confirmation dialog for restoring an archived user account.
 * Reactivates the user account and allows them to log in again.
 *
 * Features:
 * - Confirmation message with username interpolation
 * - Optional reason field for audit trail
 * - Loading state during API call
 * - Success/error toast notifications
 * - Primary action styling (green)
 */
export function UserRestoreDialog({
  isOpen,
  onClose,
  userId,
  username,
  onRestore,
}: UserRestoreDialogProps) {
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleRestore = async () => {
    setIsLoading(true);
    try {
      await onRestore(userId, reason || undefined);
      toast.success(`${username} has been restored`, {
        description: "User account reactivated successfully",
      });
      setReason("");
      onClose();
    } catch (error) {
      // Handle specific error cases
      const errorMessage =
        error instanceof Error ? error.message : "Failed to restore user";

      toast.error("Failed to restore user", {
        description: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setReason("");
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent
        className="bg-[#0d1014] border-border"
        showCloseButton={!isLoading}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-mono text-sm">
            <ArchiveRestore className="w-4 h-4 text-primary" />
            Restore User?
          </DialogTitle>
          <DialogDescription className="font-mono text-[10px]">
            This will reactivate{" "}
            <span className="text-foreground font-medium">{username}</span>'s
            account. They will be able to log in again.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="restore-reason" className="font-mono text-[10px]">
            Reason (optional)
          </Label>
          <Textarea
            id="restore-reason"
            placeholder="Enter reason for restoring this user..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={isLoading}
            className="font-mono text-[10px] min-h-20"
          />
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
            onClick={handleRestore}
            disabled={isLoading}
            className="font-mono text-[10px]"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                Restoring...
              </>
            ) : (
              <>
                <ArchiveRestore className="w-3 h-3 mr-2" />
                Restore User
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
