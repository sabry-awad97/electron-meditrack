import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex flex-col gap-1">
        <span className="text-sm font-bold tracking-tight">{title}</span>
        {subtitle && (
          <span className="text-xs text-muted-foreground">{subtitle}</span>
        )}
      </div>
      {actions && <div className="flex gap-1.5">{actions}</div>}
    </div>
  );
}

interface PageHeaderActionProps {
  children: ReactNode;
  variant?: "default" | "outline";
  onClick?: () => void;
}

export function PageHeaderAction({
  children,
  variant = "outline",
  onClick,
}: PageHeaderActionProps) {
  return (
    <Button
      variant={variant}
      size="sm"
      onClick={onClick}
      className={`font-mono text-[10px] tracking-[0.5px] uppercase h-7 px-3 ${
        variant === "default"
          ? "bg-green-600 text-black hover:bg-[#00ffb3]"
          : ""
      }`}
    >
      {children}
    </Button>
  );
}
