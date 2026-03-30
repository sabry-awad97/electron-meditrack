import { type ReactNode } from "react";
import { TooltipIconButton } from "@/components/TooltipIconButton";
import { useWindowControl } from "@meditrack/hooks";

interface AppLayoutProps {
  title: string;
  sidebar: ReactNode;
  children: ReactNode;
  rightPanel?: ReactNode;
}

export function AppLayout({
  title,
  sidebar,
  children,
  rightPanel,
}: AppLayoutProps) {
  const windowControl = useWindowControl();

  const handleWindowControl = (action: "minimize" | "maximize" | "close") => {
    windowControl.mutate(action);
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Title Bar */}
      <div
        className="flex items-center gap-2 px-3 py-2 bg-[#0d1014] border-b border-border"
        style={{ WebkitAppRegion: "drag" } as React.CSSProperties}
      >
        <TooltipIconButton
          tooltip="Close"
          onClick={() => handleWindowControl("close")}
          className="w-3 h-3 rounded-full bg-[#ff5f56] hover:brightness-110 transition-all cursor-pointer"
          style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
          aria-label="Close window"
        />

        <TooltipIconButton
          tooltip="Minimize"
          onClick={() => handleWindowControl("minimize")}
          className="w-3 h-3 rounded-full bg-[#ffbd2e] hover:brightness-110 transition-all cursor-pointer"
          style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
          aria-label="Minimize window"
        />

        <TooltipIconButton
          tooltip="Maximize"
          onClick={() => handleWindowControl("maximize")}
          className="w-3 h-3 rounded-full bg-[#27c93f] hover:brightness-110 transition-all cursor-pointer"
          style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
          aria-label="Maximize window"
        />

        <span className="font-mono text-[10px] text-muted-foreground ml-2">
          {title}
        </span>
      </div>

      {/* Body */}
      <div
        className={`grid ${rightPanel ? "grid-cols-[220px_1fr_300px]" : "grid-cols-[220px_1fr]"} flex-1 overflow-hidden`}
      >
        {/* Sidebar */}
        {sidebar}

        {/* Main Content */}
        <div className="p-4 overflow-auto">{children}</div>

        {/* Right Panel (Optional) */}
        {rightPanel && (
          <div className="border-l border-border p-3 bg-[#0d1014] overflow-auto">
            {rightPanel}
          </div>
        )}
      </div>
    </div>
  );
}
