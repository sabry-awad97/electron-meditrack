import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface UnlockAccountDialogProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  username: string;
  onUnlock: (userId: string) => Promise<void>;
}

/**
 * UnlockAccountDialog Component
 *
 * Confirmation dialog for unlocking a user account.
 * Follows the styling patterns from UserActionMenu with green accent colors.
 *
 * Features:
 * - Confirmation dialog with clear messaging
 * - Loading state during API call
 * - Success/error toast notifications
 * - Cancel and Unlock actions
 */
export function UnlockAccountDialog({
  isOpen,
  onClose,
  userId,
  username,
  onUnlock,
}: UnlockAccountDialogProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleUnlock = async () => {
    setIsLoading(true);
    try {
      await onUnlock(userId);
      toast.success(`${username}'s account has been unlocked`);
      onClose();
    } catch (error) {
      toast.error("Failed to unlock account", {
        description:
          error instanceof Error ? error.message : "An error occurred",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#0d1014] border-border">
        <DialogHeader>
          <DialogTitle className="font-mono text-[10px] text-foreground">
            Unlock Account?
          </DialogTitle>
          <DialogDescription className="font-mono text-[10px] text-muted-foreground">
            This will unlock {username}'s account and reset failed attempts to 0
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
            className="font-mono text-[10px]"
          >
            Cancel
          </Button>
          <Button
            onClick={handleUnlock}
            disabled={isLoading}
            className="font-mono text-[10px] bg-green-500 text-black hover:bg-green-600"
          >
            {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Unlock Account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
