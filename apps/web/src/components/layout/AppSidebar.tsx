import type { ReactNode } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/primitives";
import { Link, useRouterState } from "@tanstack/react-router";

interface SidebarSection {
  title: string;
  items: ReactNode;
}

interface AppSidebarProps {
  sections: SidebarSection[];
  footer?: ReactNode;
}

export function AppSidebar({ sections, footer }: AppSidebarProps) {
  return (
    <div className="h-full flex flex-col bg-[#0d1014] border-r border-border">
      {/* Scrollable sections */}
      <ScrollArea className="flex-1">
        <div className="p-3">
          {sections.map((section, index) => (
            <div key={index}>
              {index > 0 && <Separator className="bg-border mb-3" />}
              <div className="font-mono text-[8px] tracking-[2.5px] uppercase text-muted-foreground px-1.5 mb-1.5">
                {section.title}
              </div>
              <div className="space-y-0 mb-3">{section.items}</div>
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Footer section (profile dropdown) */}
      {footer && <div className="border-t border-border p-3">{footer}</div>}
    </div>
  );
}

interface NavItemProps {
  to: string;
  icon: string;
  label: string;
  status?: "running" | "idle" | "completed" | "error";
  statusLabel?: string;
}

export function NavItem({
  to,
  icon,
  label,
  status,
  statusLabel,
}: NavItemProps) {
  const router = useRouterState();
  const isActive = router.location.pathname === to;

  return (
    <Link to={to}>
      <Button
        variant="ghost"
        className={`w-full justify-start gap-2 px-2 py-1.5 h-auto font-mono text-[10px] ${
          isActive
            ? "bg-[rgba(0,229,160,0.1)] text-green-500 hover:bg-[rgba(0,229,160,0.15)]"
            : "text-muted-foreground hover:bg-[rgba(0,229,160,0.1)] hover:text-green-500"
        }`}
      >
        <span className="text-xs">{icon}</span> {label}
        {status && statusLabel && (
          <StatusBadge
            status={isActive ? "running" : status}
            className="ml-auto text-[8px] px-1 py-0"
          >
            {isActive ? "live" : statusLabel}
          </StatusBadge>
        )}
      </Button>
    </Link>
  );
}

interface SidebarButtonProps {
  icon: string;
  label: string;
  onClick?: () => void;
  status?: "running" | "idle" | "completed" | "error";
  statusLabel?: string;
}

export function SidebarButton({
  icon,
  label,
  onClick,
  status,
  statusLabel,
}: SidebarButtonProps) {
  return (
    <Button
      variant="ghost"
      onClick={onClick}
      className="w-full justify-start gap-2 px-2 py-1.5 h-auto font-mono text-[10px] text-muted-foreground"
    >
      <span className="text-xs">{icon}</span> {label}
      {status && statusLabel && (
        <StatusBadge status={status} className="ml-auto text-[8px] px-1 py-0">
          {statusLabel}
        </StatusBadge>
      )}
    </Button>
  );
}
