import { useState, useEffect } from "react";
import {
  X,
  Calendar,
  Loader2,
  FileText,
  CheckCircle2,
  XCircle,
} from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { AuditLog } from "@meditrack/schema";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { useUserLoginHistory } from "@meditrack/hooks";

/**
 * UserLoginHistoryDrawer Component
 *
 * Displays user login history in a slide-in drawer with filters and pagination.
 * Follows WebHarvest design system with industrial/utilitarian aesthetic.
 *
 * Features:
 * - Drawer slides from right (vaul)
 * - Date range picker with presets
 * - Success/failure filter
 * - TanStack Table with monospace styling
 * - Load More pagination
 * - Empty and loading states
 */

interface UserLoginHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  username: string;
}

// Date range presets
const DATE_PRESETS = [
  { label: "Today", days: 0 },
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "All time", days: null },
] as const;

/**
 * Parse user agent string to extract device information
 * Simple extraction - just gets browser and OS
 */
function parseUserAgent(userAgent: string | null): string {
  if (!userAgent) return "Unknown";

  // Simple browser detection
  if (userAgent.includes("Chrome")) return "Chrome";
  if (userAgent.includes("Firefox")) return "Firefox";
  if (userAgent.includes("Safari")) return "Safari";
  if (userAgent.includes("Edge")) return "Edge";

  return "Unknown";
}

export function UserLoginHistoryDrawer({
  isOpen,
  onClose,
  userId,
  username,
}: UserLoginHistoryDrawerProps) {
  // Filter state
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [successFilter, setSuccessFilter] = useState<boolean | null>(null);
  const [offset, setOffset] = useState(0);

  // Fetch login history from API
  const { data, isLoading, error } = useUserLoginHistory(
    userId,
    {
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      success: successFilter ?? undefined,
      limit: 50,
      offset,
    },
    isOpen, // Only fetch when drawer is open
  );

  const logins = data?.logins || [];
  const total = data?.total || 0;
  const hasMore = data?.hasMore || false;

  // Show error toast when fetch fails
  useEffect(() => {
    if (error) {
      toast.error("Failed to load login history", {
        description: error.message || "Please try again later",
      });
    }
  }, [error]);

  // Apply date preset
  const applyPreset = (days: number | null) => {
    if (days === null) {
      setStartDate(null);
      setEndDate(null);
    } else if (days === 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      setStartDate(today);
      setEndDate(new Date());
    } else {
      const start = new Date();
      start.setDate(start.getDate() - days);
      start.setHours(0, 0, 0, 0);
      setStartDate(start);
      setEndDate(new Date());
    }
    setOffset(0); // Reset pagination when filters change
  };

  // Reset offset when filters change
  useEffect(() => {
    setOffset(0);
  }, [startDate, endDate, successFilter]);

  // Table columns
  const columns: ColumnDef<AuditLog>[] = [
    {
      id: "timestamp",
      header: () => (
        <MonoText
          size="xs"
          color="muted"
          uppercase
          className="text-[8px] tracking-[1.5px]"
        >
          Timestamp
        </MonoText>
      ),
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span
            className="font-mono text-[10px] text-foreground"
            title={format(row.original.timestamp, "MMM dd, yyyy h:mm a")}
          >
            {formatDistanceToNow(row.original.timestamp, { addSuffix: true })}
          </span>
        </div>
      ),
    },
    {
      id: "ipAddress",
      header: () => (
        <MonoText
          size="xs"
          color="muted"
          uppercase
          className="text-[8px] tracking-[1.5px]"
        >
          IP Address
        </MonoText>
      ),
      cell: ({ row }) => (
        <span className="font-mono text-[10px] text-muted-foreground">
          {row.original.ipAddress || "—"}
        </span>
      ),
    },
    {
      id: "device",
      header: () => (
        <MonoText
          size="xs"
          color="muted"
          uppercase
          className="text-[8px] tracking-[1.5px]"
        >
          Device
        </MonoText>
      ),
      cell: ({ row }) => (
        <span className="font-mono text-[10px] text-muted-foreground">
          {parseUserAgent(row.original.userAgent)}
        </span>
      ),
    },
    {
      id: "status",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Status
          </MonoText>
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex justify-center items-center gap-1">
          {row.original.success ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-green-500" />
              <span className="font-mono text-[10px] text-green-500">
                Success
              </span>
            </>
          ) : (
            <>
              <XCircle className="w-4 h-4 text-red-500" />
              <span className="font-mono text-[10px] text-red-500">Failed</span>
            </>
          )}
        </div>
      ),
    },
    {
      id: "location",
      header: () => (
        <MonoText
          size="xs"
          color="muted"
          uppercase
          className="text-[8px] tracking-[1.5px]"
        >
          Location
        </MonoText>
      ),
      cell: () => (
        <span className="font-mono text-[10px] text-muted-foreground">
          Unknown
        </span>
      ),
    },
  ];

  const table = useReactTable({
    data: logins,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <Drawer open={isOpen} onOpenChange={onClose} direction="right">
      <DrawerContent
        className="fixed inset-y-0 right-0 h-full w-full sm:w-[600px] flex flex-col"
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
              <DrawerTitle className="font-display text-lg text-(--text-primary)">
                Login History
                {total > 0 && (
                  <Badge
                    variant="outline"
                    className="ml-2 font-mono text-[10px]"
                  >
                    {total}
                  </Badge>
                )}
              </DrawerTitle>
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

        {/* Filters - Fixed */}
        <div
          className="flex-none border-b px-6 py-4 space-y-4"
          style={{
            borderColor: "var(--border-color)",
            background: "var(--surface2)",
          }}
        >
          {/* Date Range Presets */}
          <div className="flex gap-2 flex-wrap">
            {DATE_PRESETS.map((preset) => (
              <Button
                key={preset.label}
                variant="outline"
                size="sm"
                onClick={() => applyPreset(preset.days)}
                className="font-mono text-[10px] h-7"
              >
                <Calendar className="w-3 h-3 mr-1" />
                {preset.label}
              </Button>
            ))}
          </div>

          {/* Custom Date Range */}
          <div className="flex gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="font-mono text-[10px] flex-1"
                >
                  {startDate ? format(startDate, "MMM dd, yyyy") : "Start date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <CalendarComponent
                  mode="single"
                  selected={startDate || undefined}
                  onSelect={(date) => setStartDate(date || null)}
                />
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="font-mono text-[10px] flex-1"
                >
                  {endDate ? format(endDate, "MMM dd, yyyy") : "End date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <CalendarComponent
                  mode="single"
                  selected={endDate || undefined}
                  onSelect={(date) => setEndDate(date || null)}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Success/Failure Filter */}
          <div className="flex gap-2">
            <Select
              value={
                successFilter === null
                  ? "all"
                  : successFilter
                    ? "success"
                    : "failed"
              }
              onValueChange={(value) =>
                setSuccessFilter(value === "all" ? null : value === "success")
              }
            >
              <SelectTrigger className="font-mono text-[10px] flex-1">
                <SelectValue placeholder="All status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="success">Success only</SelectItem>
                <SelectItem value="failed">Failed only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 min-h-0 flex flex-col">
          {isLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-(--accent-green)" />
            </div>
          ) : logins.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8">
              <FileText className="w-12 h-12 mb-4 text-(--text-dim)" />
              <MonoText className="text-[12px] text-(--text-muted)">
                No login history found for this user
              </MonoText>
              <MonoText className="text-[10px] mt-2 text-(--text-dim)">
                Try adjusting your filters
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

                {/* Load More Button */}
                {hasMore && (
                  <div className="mt-4 flex justify-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setOffset(offset + 50)}
                      disabled={isLoading}
                      className="font-mono text-[10px]"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                          Loading...
                        </>
                      ) : (
                        "Load More"
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
