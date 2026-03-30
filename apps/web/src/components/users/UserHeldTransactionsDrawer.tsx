import { useEffect } from "react";
import { X, Loader2, ShoppingCart } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerClose,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { MonoText } from "@/components/primitives";
import type { HeldTransaction } from "@meditrack/schema";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { useUserHeldTransactions } from "@meditrack/hooks";

/**
 * UserHeldTransactionsDrawer Component
 *
 * Displays user's held transactions in a slide-in drawer.
 * Follows WebHarvest design system with industrial/utilitarian aesthetic.
 *
 * Features:
 * - Drawer slides from right (vaul)
 * - Transaction count badge in header
 * - TanStack Table with monospace styling
 * - Clickable transaction IDs
 * - Empty and loading states
 */

interface UserHeldTransactionsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  username: string;
}

/**
 * Format currency amount
 */
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

export function UserHeldTransactionsDrawer({
  isOpen,
  onClose,
  userId,
  username,
}: UserHeldTransactionsDrawerProps) {
  // Fetch held transactions from API
  const { data, isLoading, error } = useUserHeldTransactions(userId, isOpen);

  const transactions = data?.transactions || [];
  const total = data?.total || 0;

  // Show error toast when fetch fails
  useEffect(() => {
    if (error) {
      toast.error("Failed to load held transactions", {
        description: error.message || "Please try again later",
      });
    }
  }, [error]);

  // Table columns
  const columns: ColumnDef<HeldTransaction>[] = [
    {
      id: "transactionId",
      header: () => (
        <MonoText
          size="xs"
          color="muted"
          uppercase
          className="text-[8px] tracking-[1.5px]"
        >
          Transaction ID
        </MonoText>
      ),
      cell: ({ row }) => (
        <button
          className="font-mono text-[10px] text-primary hover:underline cursor-pointer"
          onClick={() => {
            // TODO: Open transaction details
            toast.info("Transaction details coming soon");
          }}
        >
          {row.original.id.slice(0, 8)}
        </button>
      ),
    },
    {
      id: "customerName",
      header: () => (
        <MonoText
          size="xs"
          color="muted"
          uppercase
          className="text-[8px] tracking-[1.5px]"
        >
          Customer Name
        </MonoText>
      ),
      cell: ({ row }) => (
        <span className="font-mono text-[10px] text-foreground">
          {row.original.customer?.name || "Walk-in"}
        </span>
      ),
    },
    {
      id: "totalAmount",
      header: () => (
        <MonoText
          size="xs"
          color="muted"
          uppercase
          className="text-[8px] tracking-[1.5px]"
        >
          Total Amount
        </MonoText>
      ),
      cell: ({ row }) => (
        <span className="font-mono text-[10px] text-foreground">
          {formatCurrency(row.original.total)}
        </span>
      ),
    },
    {
      id: "itemsCount",
      header: () => (
        <MonoText
          size="xs"
          color="muted"
          uppercase
          className="text-[8px] tracking-[1.5px]"
        >
          Items Count
        </MonoText>
      ),
      cell: ({ row }) => (
        <span className="font-mono text-[10px] text-muted-foreground">
          {row.original.orderLineItems.length}
        </span>
      ),
    },
    {
      id: "heldAt",
      header: () => (
        <MonoText
          size="xs"
          color="muted"
          uppercase
          className="text-[8px] tracking-[1.5px]"
        >
          Held At
        </MonoText>
      ),
      cell: ({ row }) => (
        <span
          className="font-mono text-[10px] text-foreground"
          title={format(row.original.createdAt, "MMM dd, yyyy h:mm a")}
        >
          {formatDistanceToNow(row.original.createdAt, { addSuffix: true })}
        </span>
      ),
    },
  ];

  const table = useReactTable({
    data: transactions,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <Drawer open={isOpen} onOpenChange={onClose} direction="right">
      <DrawerContent
        className="fixed inset-y-0 right-0 h-full w-full sm:w-[700px] flex flex-col"
        style={{
          background: "var(--surface)",
          borderLeft: "1px solid var(--border-color)",
        }}
      >
        {/* Header - Fixed */}
        <DrawerHeader
          className="flex-none border-b px-6 py-4"
          style={{ borderColor: "var(--border-color)" }}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3">
                <DrawerTitle className="font-display text-lg text-(--text-primary)">
                  Held Transactions - {username}
                </DrawerTitle>
                {!isLoading && (
                  <Badge
                    variant="outline"
                    className="font-mono text-[10px] h-5"
                  >
                    {total}
                  </Badge>
                )}
              </div>
              <MonoText className="text-[10px] mt-1 text-(--text-muted)">
                @{username}
              </MonoText>
            </div>
            <DrawerClose asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 text-(--text-muted)"
              >
                <X className="h-4 w-4" />
              </Button>
            </DrawerClose>
          </div>
        </DrawerHeader>

        {/* Content - Scrollable */}
        <div className="flex-1 min-h-0 flex flex-col">
          {isLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-(--accent-green)" />
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8">
              <ShoppingCart className="w-12 h-12 mb-4 text-(--text-dim)" />
              <MonoText className="text-[12px] text-(--text-muted)">
                No held transactions for this user
              </MonoText>
            </div>
          ) : (
            <ScrollArea className="flex-1">
              <div className="p-6">
                <div
                  className="rounded-lg border overflow-hidden"
                  style={{
                    borderColor: "var(--border-color)",
                    background: "var(--bg)",
                  }}
                >
                  <table className="w-full">
                    <thead
                      className="sticky top-0 z-10"
                      style={{ background: "var(--surface2)" }}
                    >
                      {table.getHeaderGroups().map((headerGroup) => (
                        <tr key={headerGroup.id}>
                          {headerGroup.headers.map((header) => (
                            <th
                              key={header.id}
                              className="text-left p-3 border-b"
                              style={{ borderColor: "var(--border-color)" }}
                            >
                              {header.isPlaceholder
                                ? null
                                : flexRender(
                                    header.column.columnDef.header,
                                    header.getContext(),
                                  )}
                            </th>
                          ))}
                        </tr>
                      ))}
                    </thead>
                    <tbody>
                      {table.getRowModel().rows.map((row) => (
                        <tr
                          key={row.id}
                          className="border-b hover:bg-[rgba(0,229,160,0.05)] transition-colors"
                          style={{ borderColor: "var(--border-color)" }}
                        >
                          {row.getVisibleCells().map((cell) => (
                            <td key={cell.id} className="p-3">
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </ScrollArea>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
