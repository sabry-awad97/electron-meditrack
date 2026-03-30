import { forwardRef } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface TooltipIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tooltip: string;
  side?: "top" | "bottom" | "left" | "right";
}

export const TooltipIconButton = forwardRef<
  HTMLButtonElement,
  TooltipIconButtonProps
>(({ tooltip, side = "bottom", children, className, ...props }, ref) => {
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button ref={ref} className={cn(className)} {...props}>
            {children}
          </button>
        </TooltipTrigger>
        <TooltipContent
          side={side}
          className="text-xs px-2 py-1 shadow-lg"
          style={{
            backgroundColor: "#111827",
            color: "#ffffff",
            borderColor: "#374151",
            borderWidth: "1px",
            borderStyle: "solid",
          }}
          sideOffset={5}
        >
          {tooltip}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
});

TooltipIconButton.displayName = "TooltipIconButton";
