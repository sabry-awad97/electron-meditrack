import { Badge } from "@/components/ui/badge";
import { fieldTagVariants, type FieldTagVariants } from "./variants";
import { cn } from "@/lib/utils";

interface FieldTagProps extends FieldTagVariants {
  children: React.ReactNode;
  className?: string;
}

export function FieldTag({ color, children, className }: FieldTagProps) {
  return (
    <Badge
      variant="outline"
      className={cn(fieldTagVariants({ color }), "justify-center", className)}
    >
      {children}
    </Badge>
  );
}
