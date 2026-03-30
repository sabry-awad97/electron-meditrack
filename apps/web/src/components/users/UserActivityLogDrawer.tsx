import { useState, useEffect } from "react";
import {
  X,
  Calendar,
  Loader2,
  FileText,
  CheckCircle2,
  XCircle,
  Download,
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
import { useActivityLog, useExportAuditTrail } from "@meditrack/hooks";
import { PermissionGuard } from "@/components/auth/PermissionGuard";

/**
 * UserActivityLogDrawer Component
 *
 * Displays user activity logs in a slide-in drawer with filters and pagination.
 * Follows WebHarvest design system with industrial/utilitarian aesthetic.
 *
 * Features:
 * - Drawer slides from right (vaul)
 * - Date range picker with presets
 * - Action type and success filters
 * - TanStack Table with monospace styling
 * - Load More pagination
 * - Empty and loading states
 */

interface UserActivityLogDrawerProps {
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

export function UserActivityLogDrawer({
  isOpen,
  onClose,
  userId,
  username,
}: UserActivityLogDrawerProps) {
  // Filter state
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [actionFilter, setActionFilter] = useState<string | null>(null);
  const [successFilter, setSuccessFilter] = useState<boolean | null>(null);
  const [offset, setOffset] = useState(0);

  // Fetch activity logs from API
  const { data, isLoading, error } = useActivityLog(
    userId,
    {
      startDate: startDate,
      endDate: endDate,
      action: actionFilter,
      success: successFilter,
      limit: 50,
      offset,
    },
    isOpen, // Only fetch when drawer is open
  );

  const logs = data?.logs || [];
  const hasMore = data?.hasMore || false;

  // Export mutation
  const exportMutation = useExportAuditTrail();

  // Handle export to CSV
  const handleExport = async () => {
    try {
      // Determine date range for export
      const exportStartDate = startDate || new Date(0); // Beginning of time if no filter
      const exportEndDate = endDate || new Date(); // Now if no filter

      const result = await exportMutation.mutateAsync({
        startDate: exportStartDate,
        endDate: exportEndDate,
      });

      // Count entries for toast
      const lines = result.data.split("\n").filter((line) => line.trim());
      const entryCount = Math.max(0, lines.length - 1); // Subtract header row

      // Check if limit reached (10,000 entries)
      const EXPORT_LIMIT = 10000;
      if (entryCount >= EXPORT_LIMIT) {
        toast.warning(
          `Export limited to ${EXPORT_LIMIT.toLocaleString()} entries`,
          {
            description:
              "Consider narrowing your date range for a complete export",
          },
        );
      } else {
        toast.success(`Exported ${entryCount.toLocaleString()} audit entries`, {
          description: "CSV file downloaded successfully",
        });
      }

      // Trigger browser download
      const blob = new Blob([result.data], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `audit-trail-${username}-${format(new Date(), "yyyy-MM-dd-HHmmss")}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error("Failed to export audit trail", {
        description:
          error instanceof Error ? error.message : "Please try again later",
      });
    }
  };

  // Show error toast when fetch fails
  useEffect(() => {
    if (error) {
      toast.error("Failed to load activity log", {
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
  };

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
      id: "action",
      header: () => (
        <MonoText
          size="xs"
          color="muted"
          uppercase
          className="text-[8px] tracking-[1.5px]"
        >
          Action
        </MonoText>
      ),
      cell: ({ row }) => (
        <Badge variant="outline" className="font-mono text-[10px]">
          {row.original.action}
        </Badge>
      ),
    },
    {
      id: "resource",
      header: () => (
        <MonoText
          size="xs"
          color="muted"
          uppercase
          className="text-[8px] tracking-[1.5px]"
        >
          Resource
        </MonoText>
      ),
      cell: ({ row }) => (
        <span className="font-mono text-[10px] text-muted-foreground">
          {row.original.resource}
        </span>
      ),
    },
    {
      id: "success",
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
        <div className="flex justify-center">
          {row.original.success ? (
            <CheckCircle2 className="w-4 h-4 text-green-500" />
          ) : (
            <XCircle className="w-4 h-4 text-red-500" />
          )}
        </div>
      ),
    },
    {
      id: "details",
      header: () => (
        <MonoText
          size="xs"
          color="muted"
          uppercase
          className="text-[8px] tracking-[1.5px]"
        >
          Details
        </MonoText>
      ),
      cell: ({ row }) => (
        <span className="font-mono text-[10px] text-muted-foreground truncate max-w-[200px] block">
          {row.original.details || "—"}
        </span>
      ),
    },
  ];

  const table = useReactTable({
    data: logs,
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
                Activity Log
              </DrawerTitle>
              <MonoText className="text-[10px] mt-1 text-(--text-muted)">
                @{username}
              </MonoText>
            </div>
            <div className="flex items-center gap-2">
              <PermissionGuard permission="user:export_audit">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExport}
                  disabled={exportMutation.isPending || isLoading}
                  className="font-mono text-[10px] h-8"
                >
                  {exportMutation.isPending ? (
                    <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
                  ) : (
                    <Download className="w-3 h-3 mr-1.5" />
                  )}
                  Export to CSV
                </Button>
              </PermissionGuard>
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

          {/* Action and Success Filters */}
          <div className="flex gap-2">
            <Select
              value={actionFilter || "all"}
              onValueChange={(value) =>
                setActionFilter(value === "all" ? null : value)
              }
            >
              <SelectTrigger className="font-mono text-[10px] flex-1">
                <SelectValue placeholder="All actions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All actions</SelectItem>
                <SelectItem value="USER_CREATED">USER_CREATED</SelectItem>
                <SelectItem value="USER_UPDATED">USER_UPDATED</SelectItem>
                <SelectItem value="USER_LOCKED">USER_LOCKED</SelectItem>
                <SelectItem value="LOGIN_SUCCESS">LOGIN_SUCCESS</SelectItem>
                <SelectItem value="LOGIN_FAILED">LOGIN_FAILED</SelectItem>
              </SelectContent>
            </Select>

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
                <SelectItem value="all">All status</SelectItem>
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
          ) : logs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8">
              <FileText className="w-12 h-12 mb-4 text-(--text-dim)" />
              <MonoText className="text-[12px] text-(--text-muted)">
                No activity found for this user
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
                      className="font-mono text-[10px]"
                    >
                      Load More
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
