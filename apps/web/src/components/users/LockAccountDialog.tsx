import { useState } from "react";
import { Loader2, Lock } from "lucide-react";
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
import { NativeSelect } from "@/components/ui/native-select";

interface LockAccountDialogProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  username: string;
  onLock: (
    userId: string,
    durationHours: number | null,
    reason?: string,
  ) => Promise<void>;
}

/**
 * LockAccountDialog Component
 *
 * Confirmation dialog for locking a user account with duration selector.
 * Follows the design patterns from UserActionMenu with yellow/warning accent colors.
 *
 * Features:
 * - Duration selector with 8 options (1h to indefinite)
 * - Optional reason field (textarea)
 * - Cancel and Lock buttons with proper variants
 * - Loading state during API call
 * - Success/error toast notifications
 * - Dynamic description based on selected duration
 */
export function LockAccountDialog({
  isOpen,
  onClose,
  userId,
  username,
  onLock,
}: LockAccountDialogProps) {
  const [durationHours, setDurationHours] = useState<number | null>(24);
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const getDurationLabel = (hours: number | null): string => {
    if (hours === null) return "indefinite";
    if (hours === 1) return "1 hour";
    if (hours === 6) return "6 hours";
    if (hours === 12) return "12 hours";
    if (hours === 24) return "24 hours";
    if (hours === 48) return "48 hours";
    if (hours === 72) return "72 hours";
    if (hours === 168) return "1 week";
    return `${hours} hours`;
  };

  const getDescription = (): string => {
    if (durationHours === null) {
      return `This will lock ${username}'s account and prevent login until manually unlocked`;
    }
    return `This will lock ${username}'s account and prevent login for ${getDurationLabel(durationHours)}`;
  };

  const handleLock = async () => {
    setIsLoading(true);
    try {
      await onLock(userId, durationHours, reason || undefined);
      toast.success(`${username}'s account has been locked`, {
        description: `Locked for ${getDurationLabel(durationHours)}`,
      });
      setReason("");
      setDurationHours(24);
      onClose();
    } catch (error) {
      toast.error("Failed to lock account", {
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
      setDurationHours(24);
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
            Lock Account?
          </DialogTitle>
          <DialogDescription className="font-mono text-[10px] text-muted-foreground">
            {getDescription()}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="duration" className="font-mono text-[10px]">
              Lock Duration
            </Label>
            <NativeSelect
              id="duration"
              value={durationHours === null ? "null" : String(durationHours)}
              onChange={(e) =>
                setDurationHours(
                  e.target.value === "null" ? null : Number(e.target.value),
                )
              }
              disabled={isLoading}
              className="w-full font-mono text-[10px]"
            >
              <option value="1">1 hour</option>
              <option value="6">6 hours</option>
              <option value="12">12 hours</option>
              <option value="24">24 hours</option>
              <option value="48">48 hours</option>
              <option value="72">72 hours</option>
              <option value="168">1 week</option>
              <option value="null">Indefinite</option>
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
              placeholder="Enter reason for locking this account..."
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
            onClick={handleLock}
            disabled={isLoading}
            className="font-mono text-[10px] bg-yellow-500 text-black hover:bg-yellow-600"
          >
            {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            <Lock className="w-4 h-4 mr-2" />
            Lock Account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
