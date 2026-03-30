import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MonoText } from "@/components/primitives";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useHeldTransactions,
  useResumeTransaction,
  useDeleteHeldTransaction,
} from "@meditrack/hooks";
import { formatCurrency } from "@/lib/constants";
import type { HeldTransaction } from "@meditrack/schema";

interface HeldTransactionsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onResumeTransaction: (transaction: HeldTransaction) => void;
}

export function HeldTransactionsDialog({
  isOpen,
  onClose,
  onResumeTransaction,
}: HeldTransactionsDialogProps) {
  const { data: heldTransactions = [], isLoading } = useHeldTransactions();
  const resumeTransaction = useResumeTransaction();
  const deleteHeldTransaction = useDeleteHeldTransaction();
  const [resumingId, setResumingId] = useState<string | null>(null);

  const handleResume = async (transaction: HeldTransaction) => {
    setResumingId(transaction.id);
    try {
      const result = await resumeTransaction.mutateAsync({
        id: transaction.id,
        resumedBy: "current-user", // TODO: Get from auth context
      });

      if (result.success && result.transaction) {
        onResumeTransaction(result.transaction);
        onClose();
      } else {
        alert(result.message || "Failed to resume transaction");
      }
    } catch (error) {
      console.error("Error resuming transaction:", error);
      alert("Failed to resume transaction");
    } finally {
      setResumingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this held transaction?")) {
      return;
    }

    try {
      await deleteHeldTransaction.mutateAsync(id);
    } catch (error) {
      console.error("Error deleting transaction:", error);
      alert("Failed to delete transaction");
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getTimeAgo = (timestamp: string) => {
    const now = new Date();
    const then = new Date(timestamp);
    const diffMs = now.getTime() - then.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl bg-[#0d1014] border-border p-0 gap-0 h-[85vh] flex flex-col">
        <DialogHeader className="p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <span className="text-lg">⏸️</span>
            <DialogTitle className="font-mono text-[10px] tracking-[2px] uppercase text-muted-foreground font-normal">
              Held Transactions
            </DialogTitle>
            <div className="flex-1" />
            <MonoText size="xs" color="muted" className="text-[9px]">
              {isLoading
                ? "Loading..."
                : `${heldTransactions.length} transaction${heldTransactions.length !== 1 ? "s" : ""}`}
            </MonoText>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0 p-4">
          {isLoading ? (
            <div className="text-center py-12">
              <div className="w-10 h-10 border-3 border-[rgba(0,229,160,0.1)] border-t-[#00e5a0] rounded-full animate-spin mx-auto mb-2" />
              <MonoText size="xs" color="muted" className="text-[10px]">
                Loading held transactions...
              </MonoText>
            </div>
          ) : heldTransactions.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-4xl mb-2">⏸️</div>
              <MonoText size="xs" color="muted" className="text-[10px]">
                No held transactions
              </MonoText>
              <MonoText
                size="xs"
                color="muted"
                className="text-[9px] mt-1 block"
              >
                Hold a transaction to save it for later
              </MonoText>
            </div>
          ) : (
            <div className="space-y-2">
              {heldTransactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="p-3 rounded bg-card border border-border hover:border-green-500/50 transition-all"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <MonoText
                          size="xs"
                          className="text-[11px] font-bold text-green-500"
                        >
                          {transaction.holdNumber}
                        </MonoText>
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-mono">
                          {transaction.status.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[9px] text-muted-foreground">
                        <span>
                          👤{" "}
                          {transaction.cashier
                            ? `${transaction.cashier.firstName} ${transaction.cashier.lastName}`
                            : "Unknown"}
                        </span>
                        <span>•</span>
                        <span>🖥️ {transaction.registerId}</span>
                        <span>•</span>
                        <span>
                          🕒{" "}
                          {formatTimestamp(transaction.createdAt.toISOString())}
                        </span>
                        <span>•</span>
                        <span className="text-amber-400">
                          {getTimeAgo(transaction.createdAt.toISOString())}
                        </span>
                      </div>
                    </div>
                  </div>

                  {transaction.customer && (
                    <div className="mb-2 text-[9px] text-muted-foreground">
                      <span>👥 Customer: </span>
                      <span className="text-foreground">
                        {transaction.customer.name}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3 text-[9px]">
                      <span className="text-muted-foreground">
                        📦 {transaction.itemCount} item
                        {transaction.itemCount !== 1 ? "s" : ""}
                      </span>
                      {transaction.payments &&
                        transaction.payments.length > 0 && (
                          <>
                            <span className="text-muted-foreground">•</span>
                            <span className="text-green-500">
                              💳 {transaction.payments?.length || 0} payment
                              {(transaction.payments?.length || 0) !== 1
                                ? "s"
                                : ""}
                            </span>
                          </>
                        )}
                    </div>
                    <MonoText
                      size="xs"
                      className="text-[13px] font-bold text-green-500"
                    >
                      {formatCurrency(transaction.total)}
                    </MonoText>
                  </div>

                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
                    <Button
                      onClick={() => handleResume(transaction)}
                      disabled={resumingId === transaction.id}
                      className="flex-1 h-8 text-[10px] bg-green-600 text-black hover:bg-[#00ffb3] disabled:opacity-50"
                    >
                      {resumingId === transaction.id ? "Resuming..." : "Resume"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleDelete(transaction.id)}
                      disabled={resumingId === transaction.id}
                      className="h-8 px-3 text-[10px] text-red-500 hover:text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="p-3 border-t border-border flex items-center justify-between">
          <MonoText size="xs" color="muted" className="text-[9px]">
            Transactions auto-expire after 24 hours
          </MonoText>
          <Button
            variant="outline"
            onClick={onClose}
            className="h-7 px-3 text-[9px]"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
