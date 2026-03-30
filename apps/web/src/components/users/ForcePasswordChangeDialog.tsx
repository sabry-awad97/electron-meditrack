import { useState } from "react";
import { Loader2, Key } from "lucide-react";
import { toast } from "sonner";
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

interface ForcePasswordChangeDialogProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  username: string;
  onForcePasswordChange: (userId: string, reason?: string) => Promise<void>;
}

/**
 * ForcePasswordChangeDialog Component
 *
 * Confirmation dialog for forcing a user to change their password on next login.
 * Follows the design patterns from UserActionMenu with dark theme and yellow warning accent.
 *
 * Features:
 * - Warning message with username
 * - Optional reason field (textarea)
 * - Cancel and Force Change buttons with proper variants
 * - Loading state during API call
 * - Success/error toast notifications
 * - Yellow button styling (warning action, reversible)
 *
 * Integration Example (UserActionMenu.tsx):
 * ```tsx
 * import { ForcePasswordChangeDialog } from "./ForcePasswordChangeDialog";
 *
 * // Add state
 * const [isForcePasswordChangeOpen, setIsForcePasswordChangeOpen] = useState(false);
 *
 * // Add handler
 * const handleForcePasswordChange = async (userId: string, reason?: string) => {
 *   // Call your API endpoint
 *   await api.user.forcePasswordChange.mutate({ userId, reason });
 * };
 *
 * // Replace placeholder in Security submenu
 * <DropdownMenuItem
 *   onClick={() => setIsForcePasswordChangeOpen(true)}
 *   className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
 * >
 *   <Key className="w-4 h-4 mr-2" />
 *   Force Password Change
 * </DropdownMenuItem>
 *
 * // Add dialog at bottom
 * <ForcePasswordChangeDialog
 *   isOpen={isForcePasswordChangeOpen}
 *   onClose={() => setIsForcePasswordChangeOpen(false)}
 *   userId={user.id}
 *   username={user.username}
 *   onForcePasswordChange={handleForcePasswordChange}
 * />
 * ```
 */
export function ForcePasswordChangeDialog({
  isOpen,
  onClose,
  userId,
  username,
  onForcePasswordChange,
}: ForcePasswordChangeDialogProps) {
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleForceChange = async () => {
    setIsLoading(true);
    try {
      await onForcePasswordChange(userId, reason || undefined);
      toast.success(`Password change required for ${username}`, {
        description: "All sessions revoked",
      });
      setReason("");
      onClose();
    } catch (error) {
      toast.error("Failed to force password change", {
        description:
          error instanceof Error ? error.message : "An error occurred",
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
          <DialogTitle className="font-mono text-[10px] text-foreground">
            Force Password Change?
          </DialogTitle>
          <DialogDescription className="font-mono text-[10px] text-muted-foreground">
            This will require {username} to change their password on next login.
            All active sessions will be revoked.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="reason" className="font-mono text-[10px]">
            Reason (optional)
          </Label>
          <Textarea
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Enter reason for forcing password change..."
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
            onClick={handleForceChange}
            disabled={isLoading}
            className="font-mono text-[10px] bg-yellow-500 text-black hover:bg-yellow-600"
          >
            {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            <Key className="w-4 h-4 mr-2" />
            Force Password Change
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
