import { Badge } from "@/components/ui/badge";
import { statusBadgeVariants, type StatusBadgeVariants } from "./variants";
import { cn } from "@/lib/utils";

interface StatusBadgeProps extends StatusBadgeVariants {
  children: React.ReactNode;
  className?: string;
}

const statusColorMap = {
  running: "var(--accent-green)",
  idle: "var(--text-muted)",
  error: "var(--danger)",
  completed: "#4dddff",
};

export function StatusBadge({
  status = "idle",
  children,
  className,
}: StatusBadgeProps) {
  const textColor = status ? { color: statusColorMap[status] } : {};

  return (
    <Badge
      className={cn(statusBadgeVariants({ status }), "ml-auto", className)}
      style={textColor}
    >
      {children}
    </Badge>
  );
}
