import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { orpc } from "./orpc";

interface ExportAuditTrailInput {
  startDate: Date;
  endDate: Date;
}

interface ExportAuditTrailResult {
  data: string;
}

/**
 * Hook to export audit trail as CSV
 *
 * @returns Mutation for exporting audit trail
 *
 * @example
 * ```tsx
 * const exportAuditTrail = useExportAuditTrail();
 *
 * const handleExport = async () => {
 *   const result = await exportAuditTrail.mutateAsync({
 *     startDate: new Date("2024-01-01"),
 *     endDate: new Date(),
 *   });
 *
 *   // Trigger browser download
 *   const blob = new Blob([result.data], { type: "text/csv" });
 *   const url = URL.createObjectURL(blob);
 *   const a = document.createElement("a");
 *   a.href = url;
 *   a.download = `audit-trail-${Date.now()}.csv`;
 *   a.click();
 *   URL.revokeObjectURL(url);
 * };
 * ```
 */
export function useExportAuditTrail(): UseMutationResult<
  ExportAuditTrailResult,
  Error,
  ExportAuditTrailInput
> {
  return useMutation({
    mutationFn: (input: ExportAuditTrailInput) =>
      orpc.audit.exportCSV.call(input),
  });
}
