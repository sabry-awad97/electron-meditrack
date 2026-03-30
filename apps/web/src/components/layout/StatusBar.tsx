import { Button } from "@/components/ui/button";
import { type ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";

const statusBarItemVariants = cva(
  "h-full px-2 py-0 rounded-none font-mono text-[9px] hover:bg-[rgba(0,229,160,0.05)] transition-colors border-r border-border last:border-r-0",
  {
    variants: {
      color: {
        default: "text-muted-foreground hover:text-foreground",
        green: "text-green-500 hover:text-green-400",
        orange: "text-orange-500 hover:text-orange-400",
        red: "text-red-500 hover:text-red-400",
        blue: "text-blue-500 hover:text-blue-400",
        purple: "text-purple-500 hover:text-purple-400",
      },
    },
    defaultVariants: {
      color: "default",
    },
  },
);

interface StatusBarItemProps extends VariantProps<
  typeof statusBarItemVariants
> {
  icon?: string;
  label: string;
  value?: string | number;
  onClick?: () => void;
  tooltip?: string;
}

export function StatusBarItem({
  icon,
  label,
  value,
  onClick,
  color,
  tooltip,
}: StatusBarItemProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      title={tooltip}
      className={statusBarItemVariants({ color })}
    >
      {icon && <span className="mr-1 text-[10px]">{icon}</span>}
      <span className="tracking-[0.3px]">{label}</span>
      {value !== undefined && (
        <span className="ml-1.5 font-semibold">{value}</span>
      )}
    </Button>
  );
}

interface StatusBarProps {
  children: ReactNode;
}

export function StatusBar({ children }: StatusBarProps) {
  return (
    <div className="h-6 bg-[#0d1014] border-t border-border flex items-center justify-between">
      {children}
    </div>
  );
}

interface StatusBarLeftProps {
  children: ReactNode;
}

function StatusBarLeft({ children }: StatusBarLeftProps) {
  return <div className="flex items-center h-full">{children}</div>;
}

interface StatusBarRightProps {
  children: ReactNode;
}

function StatusBarRight({ children }: StatusBarRightProps) {
  return <div className="flex items-center h-full">{children}</div>;
}

StatusBar.Left = StatusBarLeft;
StatusBar.Right = StatusBarRight;
StatusBar.Item = StatusBarItem;

export { StatusBarLeft, StatusBarRight };
