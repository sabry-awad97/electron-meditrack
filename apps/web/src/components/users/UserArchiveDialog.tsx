import { useState } from "react";
import { toast } from "sonner";
import { Archive, Loader2 } from "lucide-react";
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

interface UserArchiveDialogProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  username: string;
  onArchive: (userId: string, reason?: string) => Promise<void>;
}

/**
 * UserArchiveDialog Component
 *
 * Confirmation dialog for archiving a user account.
 * Deactivates the user and revokes all sessions while preserving audit history.
 *
 * Features:
 * - Warning message with username interpolation
 * - Optional reason field for audit trail
 * - Loading state during API call
 * - Success/error toast notifications
 * - Destructive action styling (red)
 */
export function UserArchiveDialog({
  isOpen,
  onClose,
  userId,
  username,
  onArchive,
}: UserArchiveDialogProps) {
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleArchive = async () => {
    setIsLoading(true);
    try {
      await onArchive(userId, reason || undefined);
      toast.success(`${username} has been archived`, {
        description: "User account deactivated and sessions revoked",
      });
      setReason("");
      onClose();
    } catch (error) {
      // Handle specific error cases
      const errorMessage =
        error instanceof Error ? error.message : "Failed to archive user";

      if (errorMessage.includes("cannot archive self")) {
        toast.error("Cannot archive your own account", {
          description: "You cannot archive the account you are currently using",
        });
      } else if (errorMessage.includes("last admin")) {
        toast.error("Cannot archive last admin", {
          description: "At least one admin user must remain active",
        });
      } else {
        toast.error("Failed to archive user", {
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
            <Archive className="w-4 h-4 text-red-500" />
            Archive User?
          </DialogTitle>
          <DialogDescription className="font-mono text-[10px]">
            This will deactivate{" "}
            <span className="text-foreground font-medium">{username}</span> and
            revoke all sessions. Audit history preserved. Can be reversed.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="archive-reason" className="font-mono text-[10px]">
            Reason (optional)
          </Label>
          <Textarea
            id="archive-reason"
            placeholder="Enter reason for archiving this user..."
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
            variant="destructive"
            onClick={handleArchive}
            disabled={isLoading}
            className="font-mono text-[10px]"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                Archiving...
              </>
            ) : (
              <>
                <Archive className="w-3 h-3 mr-2" />
                Archive User
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
