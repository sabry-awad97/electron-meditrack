import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CardContent } from "@/components/ui/card";
import type { AuditLogFilters as Filters } from "@meditrack/schema";
import { MonoText } from "@/components/primitives";

interface AuditLogFiltersProps {
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
}

export function AuditLogFilters({
  filters,
  onFiltersChange,
}: AuditLogFiltersProps) {
  const handleReset = () => {
    onFiltersChange({
      userId: null,
      action: null,
      resource: null,
      startDate: null,
      endDate: null,
      success: null,
    });
  };

  return (
    <CardContent className="p-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* User ID Filter */}
        <div className="space-y-2">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[9px] block"
          >
            User ID
          </MonoText>
          <Input
            placeholder="Filter by user ID..."
            value={filters.userId || ""}
            onChange={(e) =>
              onFiltersChange({
                ...filters,
                userId: e.target.value || null,
              })
            }
            className="h-9 text-[11px] font-mono bg-background border-border"
          />
        </div>

        {/* Action Filter */}
        <div className="space-y-2">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[9px] block"
          >
            Action
          </MonoText>
          <Input
            placeholder="Filter by action..."
            value={filters.action || ""}
            onChange={(e) =>
              onFiltersChange({
                ...filters,
                action: e.target.value || null,
              })
            }
            className="h-9 text-[11px] font-mono bg-background border-border"
          />
        </div>

        {/* Resource Filter */}
        <div className="space-y-2">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[9px] block"
          >
            Resource
          </MonoText>
          <Input
            placeholder="Filter by resource..."
            value={filters.resource || ""}
            onChange={(e) =>
              onFiltersChange({
                ...filters,
                resource: e.target.value || null,
              })
            }
            className="h-9 text-[11px] font-mono bg-background border-border"
          />
        </div>

        {/* Start Date Filter */}
        <div className="space-y-2">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[9px] block"
          >
            Start Date
          </MonoText>
          <Input
            type="date"
            value={
              filters.startDate
                ? new Date(filters.startDate).toISOString().split("T")[0]
                : ""
            }
            onChange={(e) =>
              onFiltersChange({
                ...filters,
                startDate: e.target.value ? new Date(e.target.value) : null,
              })
            }
            className="h-9 text-[11px] font-mono bg-background border-border"
          />
        </div>

        {/* End Date Filter */}
        <div className="space-y-2">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[9px] block"
          >
            End Date
          </MonoText>
          <Input
            type="date"
            value={
              filters.endDate
                ? new Date(filters.endDate).toISOString().split("T")[0]
                : ""
            }
            onChange={(e) =>
              onFiltersChange({
                ...filters,
                endDate: e.target.value ? new Date(e.target.value) : null,
              })
            }
            className="h-9 text-[11px] font-mono bg-background border-border"
          />
        </div>

        {/* Success Filter */}
        <div className="space-y-2">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[9px] block"
          >
            Status
          </MonoText>
          <Select
            value={
              filters.success === null
                ? "all"
                : filters.success
                  ? "success"
                  : "failed"
            }
            onValueChange={(value) =>
              onFiltersChange({
                ...filters,
                success:
                  value === "all" ? null : value === "success" ? true : false,
              })
            }
          >
            <SelectTrigger className="h-9 text-[11px] font-mono bg-background border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border">
              <SelectItem value="all" className="font-mono text-[11px]">
                All
              </SelectItem>
              <SelectItem value="success" className="font-mono text-[11px]">
                Success
              </SelectItem>
              <SelectItem value="failed" className="font-mono text-[11px]">
                Failed
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Reset Button */}
      <div className="mt-4 flex justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={handleReset}
          className="font-mono text-[10px] uppercase"
        >
          Reset Filters
        </Button>
      </div>
    </CardContent>
  );
}
