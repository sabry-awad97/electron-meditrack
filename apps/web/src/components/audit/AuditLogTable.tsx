import { useAuditLogs } from "@meditrack/hooks";
import type { AuditLogFilters } from "@meditrack/schema";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { MonoText, StatusBadge } from "@/components/primitives";
import { Card, CardContent } from "@/components/ui/card";

interface AuditLogTableProps {
  filters: AuditLogFilters;
}

export function AuditLogTable({ filters }: AuditLogTableProps) {
  const { data: logs = [], isLoading } = useAuditLogs(filters);

  if (isLoading) {
    return (
      <Card className="bg-card border-border">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="text-muted-foreground">Loading audit logs...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (logs.length === 0) {
    return (
      <Card className="bg-card border-border">
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center py-12">
            <div className="text-4xl mb-4">📋</div>
            <h3 className="text-lg font-semibold text-foreground mb-2">
              No audit logs found
            </h3>
            <p className="text-sm text-muted-foreground">
              Try adjusting your filters to see more results
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card border-border">
      <CardContent className="p-0">
        <div className="overflow-auto max-h-[600px]">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="font-mono text-[10px] text-muted-foreground uppercase">
                  Timestamp
                </TableHead>
                <TableHead className="font-mono text-[10px] text-muted-foreground uppercase">
                  User
                </TableHead>
                <TableHead className="font-mono text-[10px] text-muted-foreground uppercase">
                  Action
                </TableHead>
                <TableHead className="font-mono text-[10px] text-muted-foreground uppercase">
                  Resource
                </TableHead>
                <TableHead className="font-mono text-[10px] text-muted-foreground uppercase">
                  Status
                </TableHead>
                <TableHead className="font-mono text-[10px] text-muted-foreground uppercase">
                  IP Address
                </TableHead>
                <TableHead className="font-mono text-[10px] text-muted-foreground uppercase">
                  Details
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow
                  key={log.id}
                  className="border-border hover:bg-muted/50"
                >
                  <TableCell>
                    <MonoText size="xs" className="text-[10px]">
                      {new Date(log.timestamp).toLocaleString()}
                    </MonoText>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <MonoText size="xs" className="text-[10px]">
                        {log.username || "System"}
                      </MonoText>
                      {log.userId && (
                        <MonoText
                          size="xs"
                          color="muted"
                          className="text-[9px]"
                        >
                          {log.userId.slice(0, 8)}
                        </MonoText>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="font-mono text-[9px] bg-muted/30"
                    >
                      {log.action}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <MonoText size="xs" className="text-[10px]">
                      {log.resource}
                    </MonoText>
                    {log.resourceId && (
                      <MonoText
                        size="xs"
                        color="muted"
                        className="text-[9px] block"
                      >
                        {log.resourceId.slice(0, 8)}
                      </MonoText>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={log.success ? "running" : "error"}>
                      {log.success ? "Success" : "Failed"}
                    </StatusBadge>
                  </TableCell>
                  <TableCell>
                    <MonoText size="xs" className="text-[10px]">
                      {log.ipAddress || "—"}
                    </MonoText>
                  </TableCell>
                  <TableCell>
                    <MonoText
                      size="xs"
                      color="muted"
                      className="text-[9px] max-w-xs truncate"
                    >
                      {log.details || log.errorMessage || "—"}
                    </MonoText>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
