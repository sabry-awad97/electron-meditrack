import { useState } from "react";
import { toast } from "sonner";
import { ArrowRightLeft, Loader2 } from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MonoText } from "@/components/primitives";
import {
  useActiveUsers,
  useTransferTransactionOwnership,
} from "@meditrack/hooks";
import { formatCurrency } from "@/lib/constants";
import type { HeldTransaction } from "@meditrack/schema";

interface TransferOwnershipDialogProps {
  isOpen: boolean;
  onClose: () => void;
  sourceUser: {
    id: string;
    username: string;
  };
  transactions: HeldTransaction[];
  branchId: string;
}

/**
 * TransferOwnershipDialog Component
 *
 * Dialog for transferring transaction ownership with multi-select.
 *
 * Features:
 * - Shows source user (read-only)
 * - Transaction multi-select checklist with Transaction ID, Customer, Total, Held At
 * - "Select All" checkbox
 * - Target user selector (active users in same branch)
 * - Optional reason field
 * - Loading state during transfer
 * - Success toast with count and username
 */
export function TransferOwnershipDialog({
  isOpen,
  onClose,
  sourceUser,
  transactions,
  branchId,
}: TransferOwnershipDialogProps) {
  const [selectedTransactionIds, setSelectedTransactionIds] = useState<
    Set<string>
  >(new Set());
  const [targetUserId, setTargetUserId] = useState<string>("");
  const [reason, setReason] = useState("");

  const { data: activeUsers = [], isLoading: isLoadingUsers } =
    useActiveUsers(branchId);
  const transferOwnership = useTransferTransactionOwnership();

  const isLoading = transferOwnership.isPending;

  // Filter out the source user from target user list
  const availableUsers = activeUsers.filter(
    (user) => user.id !== sourceUser.id,
  );

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedTransactionIds(new Set(transactions.map((t) => t.id)));
    } else {
      setSelectedTransactionIds(new Set());
    }
  };

  const handleToggleTransaction = (transactionId: string) => {
    const newSelected = new Set(selectedTransactionIds);
    if (newSelected.has(transactionId)) {
      newSelected.delete(transactionId);
    } else {
      newSelected.add(transactionId);
    }
    setSelectedTransactionIds(newSelected);
  };

  const handleTransfer = async () => {
    if (selectedTransactionIds.size === 0) {
      toast.error("No transactions selected", {
        description: "Please select at least one transaction to transfer",
      });
      return;
    }

    if (!targetUserId) {
      toast.error("No target user selected", {
        description: "Please select a user to transfer ownership to",
      });
      return;
    }

    try {
      const result = await transferOwnership.mutateAsync({
        transactionIds: Array.from(selectedTransactionIds),
        targetUserId,
        reason: reason || undefined,
      });

      if (result.success) {
        toast.success(
          `Transferred ${result.transferredCount} transaction${result.transferredCount !== 1 ? "s" : ""} to ${result.targetUsername}`,
          {
            description: reason
              ? `Reason: ${reason}`
              : "Ownership transferred successfully",
          },
        );
        handleClose();
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to transfer transaction ownership";
      toast.error("Transfer failed", {
        description: errorMessage,
      });
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setSelectedTransactionIds(new Set());
      setTargetUserId("");
      setReason("");
      onClose();
    }
  };

  const formatTimestamp = (timestamp: Date) => {
    return new Date(timestamp).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const allSelected =
    transactions.length > 0 &&
    selectedTransactionIds.size === transactions.length;
  const someSelected =
    selectedTransactionIds.size > 0 &&
    selectedTransactionIds.size < transactions.length;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent
        className="max-w-3xl bg-[#0d1014] border-border p-0 gap-0 h-[85vh] flex flex-col"
        showCloseButton={!isLoading}
      >
        <DialogHeader className="p-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2 font-mono text-sm">
            <ArrowRightLeft className="w-4 h-4 text-primary" />
            Transfer Transaction Ownership
          </DialogTitle>
          <DialogDescription className="font-mono text-[10px]">
            Transfer ownership of held transactions to another user
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0 p-4">
          <div className="space-y-4">
            {/* Source User (Read-only) */}
            <div className="space-y-2">
              <Label className="font-mono text-[10px]">Source User</Label>
              <div className="p-2 rounded-md bg-muted/20 border border-border">
                <MonoText size="xs" className="text-[11px]">
                  {sourceUser.username}
                </MonoText>
              </div>
            </div>

            {/* Transaction Multi-select */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="font-mono text-[10px]">
                  Transactions ({selectedTransactionIds.size} of{" "}
                  {transactions.length} selected)
                </Label>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="select-all"
                    checked={allSelected}
                    onCheckedChange={handleSelectAll}
                    className="data-[state=indeterminate]:bg-primary/50"
                    aria-label="Select all transactions"
                  />
                  <Label
                    htmlFor="select-all"
                    className="font-mono text-[10px] cursor-pointer"
                  >
                    Select All
                  </Label>
                </div>
              </div>

              <div className="border border-border rounded-md overflow-hidden">
                {/* Table Header */}
                <div className="grid grid-cols-[40px_1fr_1.5fr_120px_140px] gap-2 p-2 bg-muted/20 border-b border-border">
                  <div></div>
                  <MonoText
                    size="xs"
                    color="muted"
                    className="text-[9px] uppercase"
                  >
                    ID
                  </MonoText>
                  <MonoText
                    size="xs"
                    color="muted"
                    className="text-[9px] uppercase"
                  >
                    Customer
                  </MonoText>
                  <MonoText
                    size="xs"
                    color="muted"
                    className="text-[9px] uppercase text-right"
                  >
                    Total
                  </MonoText>
                  <MonoText
                    size="xs"
                    color="muted"
                    className="text-[9px] uppercase"
                  >
                    Held At
                  </MonoText>
                </div>

                {/* Transaction List */}
                <div className="max-h-[300px] overflow-y-auto">
                  {transactions.length === 0 ? (
                    <div className="p-4 text-center">
                      <MonoText size="xs" color="muted" className="text-[10px]">
                        No transactions available
                      </MonoText>
                    </div>
                  ) : (
                    transactions.map((transaction) => (
                      <div
                        key={transaction.id}
                        className="grid grid-cols-[40px_1fr_1.5fr_120px_140px] gap-2 p-2 border-b border-border last:border-b-0 hover:bg-muted/10 transition-colors cursor-pointer"
                        onClick={() => handleToggleTransaction(transaction.id)}
                      >
                        <div className="flex items-center justify-center">
                          <Checkbox
                            checked={selectedTransactionIds.has(transaction.id)}
                            onCheckedChange={() =>
                              handleToggleTransaction(transaction.id)
                            }
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                        <MonoText size="xs" className="text-[10px]">
                          {transaction.holdNumber}
                        </MonoText>
                        <MonoText size="xs" className="text-[10px]">
                          {transaction.customer?.name || "Walk-in"}
                        </MonoText>
                        <MonoText
                          size="xs"
                          className="text-[10px] text-right text-primary"
                        >
                          {formatCurrency(transaction.total)}
                        </MonoText>
                        <MonoText size="xs" className="text-[10px]">
                          {formatTimestamp(transaction.createdAt)}
                        </MonoText>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Target User Selector */}
            <div className="space-y-2">
              <Label htmlFor="target-user" className="font-mono text-[10px]">
                Target User
              </Label>
              <Select
                value={targetUserId}
                onValueChange={setTargetUserId}
                disabled={isLoading || isLoadingUsers}
              >
                <SelectTrigger
                  id="target-user"
                  className="w-full font-mono text-[10px]"
                >
                  <SelectValue placeholder="Select a user..." />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingUsers ? (
                    <div className="p-2 text-center">
                      <MonoText size="xs" color="muted" className="text-[10px]">
                        Loading users...
                      </MonoText>
                    </div>
                  ) : availableUsers.length === 0 ? (
                    <div className="p-2 text-center">
                      <MonoText size="xs" color="muted" className="text-[10px]">
                        No available users
                      </MonoText>
                    </div>
                  ) : (
                    availableUsers.map((user) => (
                      <SelectItem
                        key={user.id}
                        value={user.id}
                        className="font-mono text-[10px]"
                      >
                        {user.username}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Optional Reason Field */}
            <div className="space-y-2">
              <Label
                htmlFor="transfer-reason"
                className="font-mono text-[10px]"
              >
                Reason (optional)
              </Label>
              <Textarea
                id="transfer-reason"
                placeholder="Enter reason for transferring ownership..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={isLoading}
                className="font-mono text-[10px] min-h-20"
              />
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="p-4 border-t border-border">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isLoading}
            className="font-mono text-[10px]"
          >
            Cancel
          </Button>
          <Button
            onClick={handleTransfer}
            disabled={
              isLoading || selectedTransactionIds.size === 0 || !targetUserId
            }
            className="font-mono text-[10px]"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                Transferring...
              </>
            ) : (
              <>
                <ArrowRightLeft className="w-3 h-3 mr-2" />
                Transfer Ownership
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
