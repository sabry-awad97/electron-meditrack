import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MonoText } from "@/components/primitives";
import {
  useExportAuditLogsJSON,
  useExportAuditLogsCSV,
} from "@meditrack/hooks";

interface AuditLogExportProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuditLogExport({ isOpen, onClose }: AuditLogExportProps) {
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  const exportJSON = useExportAuditLogsJSON();
  const exportCSV = useExportAuditLogsCSV();

  const handleExport = async (format: "json" | "csv") => {
    if (!startDate || !endDate) {
      alert("Please select both start and end dates");
      return;
    }

    try {
      const params = {
        startDate: new Date(startDate),
        endDate: new Date(endDate),
      };

      const result =
        format === "json"
          ? await exportJSON.mutateAsync(params)
          : await exportCSV.mutateAsync(params);

      // Create download link
      const blob = new Blob([result.data], {
        type: format === "json" ? "application/json" : "text/csv",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `audit-logs-${startDate}-to-${endDate}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      onClose();
    } catch (error) {
      console.error("Export failed:", error);
      alert("Failed to export audit logs");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            Export Audit Logs
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Select a date range to export audit logs
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Start Date */}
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
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-9 text-[11px] font-mono bg-background border-border"
            />
          </div>

          {/* End Date */}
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
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-9 text-[11px] font-mono bg-background border-border"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            className="font-mono text-[10px] uppercase"
          >
            Cancel
          </Button>
          <Button
            variant="outline"
            onClick={() => handleExport("csv")}
            disabled={exportCSV.isPending}
            className="font-mono text-[10px] uppercase"
          >
            {exportCSV.isPending ? "Exporting..." : "Export CSV"}
          </Button>
          <Button
            variant="default"
            onClick={() => handleExport("json")}
            disabled={exportJSON.isPending}
            className="font-mono text-[10px] uppercase bg-primary text-primary-foreground"
          >
            {exportJSON.isPending ? "Exporting..." : "Export JSON"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
