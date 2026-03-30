import { useState } from "react";
import { Loader2 } from "lucide-react";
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

interface RevokeSessionsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  username: string;
  onRevoke: (userId: string, reason?: string) => Promise<{ count: number }>;
}

/**
 * RevokeSessionsDialog Component
 *
 * Confirmation dialog for revoking all user sessions.
 * Follows the design patterns from UserActionMenu with dark theme and green accents.
 *
 * Features:
 * - Warning message with username
 * - Optional reason field (textarea)
 * - Cancel and Revoke buttons with proper variants
 * - Loading state during API call
 * - Success/error toast notifications
 *
 * Integration Example (UserActionMenu.tsx):
 * ```tsx
 * import { RevokeSessionsDialog } from "./RevokeSessionsDialog";
 *
 * // Add state
 * const [isRevokeSessionsOpen, setIsRevokeSessionsOpen] = useState(false);
 *
 * // Add handler
 * const handleRevokeSessions = async (userId: string, reason?: string) => {
 *   // Call your API endpoint
 *   const response = await api.user.revokeSessions.mutate({ userId, reason });
 *   return { count: response.count };
 * };
 *
 * // Replace placeholder in Security submenu
 * <DropdownMenuItem
 *   onClick={() => setIsRevokeSessionsOpen(true)}
 *   className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
 * >
 *   <LogOut className="w-4 h-4 mr-2" />
 *   Revoke All Sessions
 * </DropdownMenuItem>
 *
 * // Add dialog at bottom
 * <RevokeSessionsDialog
 *   isOpen={isRevokeSessionsOpen}
 *   onClose={() => setIsRevokeSessionsOpen(false)}
 *   userId={user.id}
 *   username={user.username}
 *   onRevoke={handleRevokeSessions}
 * />
 * ```
 */
export function RevokeSessionsDialog({
  isOpen,
  onClose,
  userId,
  username,
  onRevoke,
}: RevokeSessionsDialogProps) {
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleRevoke = async () => {
    setIsLoading(true);
    try {
      const result = await onRevoke(userId, reason || undefined);
      toast.success(`All sessions revoked for ${username}`, {
        description: `${result.count} session${result.count !== 1 ? "s" : ""} revoked`,
      });
      setReason("");
      onClose();
    } catch (error) {
      toast.error("Failed to revoke sessions", {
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
            Revoke All Sessions?
          </DialogTitle>
          <DialogDescription className="font-mono text-[10px] text-muted-foreground">
            This will immediately log out {username} from all devices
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
            placeholder="Enter reason for revoking sessions..."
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
            onClick={handleRevoke}
            disabled={isLoading}
            className="font-mono text-[10px]"
          >
            {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Revoke All Sessions
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
