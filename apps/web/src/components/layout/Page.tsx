import { type ReactNode, createContext, useState } from "react";
import { TooltipIconButton } from "@/components/TooltipIconButton";
import { useWindowControl } from "@meditrack/hooks";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useNavigate } from "@tanstack/react-router";

interface PageContextValue {
  title: string;
}

const PageContext = createContext<PageContextValue | undefined>(undefined);

interface PageProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  statusBar?: ReactNode;
}

export function Page({ title, subtitle, children, statusBar }: PageProps) {
  const windowControl = useWindowControl();
  const navigate = useNavigate();
  const [isClosing, setIsClosing] = useState(false);

  // Global navigation hotkeys
  useHotkey("Mod+1", () => navigate({ to: "/" }));
  useHotkey("Mod+2", () => navigate({ to: "/pos" }));
  useHotkey("Mod+3", () => navigate({ to: "/inventory" }));

  const handleWindowControl = (action: "minimize" | "maximize" | "close") => {
    if (action === "close") {
      setIsClosing(true);
      // Small delay to show the overlay before closing
      setTimeout(() => {
        windowControl.mutate(action);
      }, 100);
    } else {
      windowControl.mutate(action);
    }
  };

  return (
    <PageContext.Provider value={{ title }}>
      <div className="h-screen w-full overflow-hidden flex flex-col bg-background relative">
        {/* Shutdown Overlay */}
        {isClosing && (
          <div className="absolute inset-0 bg-[#0d1014] flex flex-col items-center justify-center z-9999">
            <div className="w-10 h-10 border-3 border-[rgba(0,229,160,0.1)] border-t-[#00e5a0] rounded-full animate-spin mb-5" />
            <div className="font-mono text-[11px] text-[#00e5a0] tracking-[2px] uppercase">
              Shutting down...
            </div>
          </div>
        )}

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

          <div className="flex items-center gap-2 ml-2">
            <span className="font-mono text-[10px] text-foreground">
              {title}
            </span>
            {subtitle && (
              <>
                <span className="font-mono text-[10px] text-muted-foreground">
                  ·
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {subtitle}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-hidden flex min-w-0 min-h-0">
          {children}
        </div>

        {/* Status Bar */}
        {statusBar}
      </div>
    </PageContext.Provider>
  );
}

interface PageLeftProps {
  children: ReactNode;
  width?: string;
}

function PageLeft({ children, width = "220px" }: PageLeftProps) {
  return (
    <div
      className="bg-[#0d1014] border-r border-border overflow-auto shrink-0"
      style={{ width, minWidth: width, maxWidth: width }}
    >
      {children}
    </div>
  );
}

interface PageContentProps {
  children: ReactNode;
  padding?: boolean; // Control whether to apply default padding
}

function PageContent({ children, padding = true }: PageContentProps) {
  return (
    <div
      className={`flex-1 flex flex-col min-w-0 min-h-0 relative overflow-hidden ${
        padding ? "p-6" : ""
      }`}
    >
      {children}
    </div>
  );
}

interface PageRightProps {
  children: ReactNode;
  width?: string;
  padding?: boolean; // Control whether to apply default padding
}

function PageRight({
  children,
  width = "320px",
  padding = true,
}: PageRightProps) {
  return (
    <div
      className={`border-l border-border bg-[#0d1014] overflow-auto shrink-0 ${
        padding ? "p-6" : ""
      }`}
      style={{ width, minWidth: width, maxWidth: width }}
    >
      {children}
    </div>
  );
}

Page.Left = PageLeft;
Page.Content = PageContent;
Page.Right = PageRight;

export { PageLeft, PageContent, PageRight };
