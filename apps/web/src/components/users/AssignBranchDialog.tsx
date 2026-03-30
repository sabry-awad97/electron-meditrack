import { useState, useEffect } from "react";
import { Loader2, Users } from "lucide-react";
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
import { useBranchSelectOptions } from "@meditrack/hooks";

interface AssignBranchDialogProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  username: string;
  currentBranchId: string | null;
  onAssignBranch: (
    userId: string,
    branchId: string,
    reason?: string,
  ) => Promise<void>;
}

/**
 * AssignBranchDialog Component
 *
 * Dialog for assigning users to branches with branch selector.
 * Follows the design patterns from UserActionMenu with green accent colors.
 *
 * Features:
 * - Branch selector using useBranchSelectOptions hook
 * - Display format: "{branch.name} ({branch.code})"
 * - Optional reason field (textarea)
 * - Cancel and Assign buttons with proper variants
 * - Loading state during API call and branch fetching
 * - Success/error toast notifications
 * - Default to current branch if exists
 */
export function AssignBranchDialog({
  isOpen,
  onClose,
  userId,
  username,
  currentBranchId,
  onAssignBranch,
}: AssignBranchDialogProps) {
  const [branchId, setBranchId] = useState<string>(currentBranchId || "");
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { data: branchOptions, isLoading: isBranchesLoading } =
    useBranchSelectOptions();

  // Update branchId when currentBranchId changes
  useEffect(() => {
    if (currentBranchId) {
      setBranchId(currentBranchId);
    }
  }, [currentBranchId]);

  const handleAssign = async () => {
    if (!branchId) {
      toast.error("Please select a branch");
      return;
    }

    setIsLoading(true);
    try {
      await onAssignBranch(userId, branchId, reason || undefined);

      // Find branch name for toast
      const selectedBranch = branchOptions?.find((b) => b.id === branchId);
      const branchName = selectedBranch
        ? selectedBranch.label
        : "selected branch";

      toast.success(`${username} assigned to ${branchName}`, {
        description: "Branch assignment updated",
      });
      setReason("");
      setBranchId(currentBranchId || "");
      onClose();
    } catch (error) {
      toast.error("Failed to assign branch", {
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
      setBranchId(currentBranchId || "");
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
            Assign to Branch?
          </DialogTitle>
          <DialogDescription className="font-mono text-[10px] text-muted-foreground">
            This will assign {username} to the selected branch
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="branch" className="font-mono text-[10px]">
              Select Branch
            </Label>
            {isBranchesLoading ? (
              <NativeSelect
                id="branch"
                disabled
                className="w-full font-mono text-[10px]"
              >
                <option>Loading branches...</option>
              </NativeSelect>
            ) : (
              <NativeSelect
                id="branch"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                disabled={isLoading}
                className="w-full font-mono text-[10px]"
              >
                <option value="">Select a branch</option>
                {branchOptions?.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason" className="font-mono text-[10px]">
              Reason (optional)
            </Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason for branch assignment..."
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
            onClick={handleAssign}
            disabled={isLoading || isBranchesLoading || !branchId}
            className="font-mono text-[10px] bg-green-500 text-black hover:bg-green-600"
          >
            {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            <Users className="w-4 h-4 mr-2" />
            Assign to Branch
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
