import { useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Clock } from "lucide-react";

/**
 * Session timeout dialog props
 */
export interface SessionTimeoutDialogProps {
  /**
   * Whether the dialog is open
   */
  open: boolean;

  /**
   * Seconds remaining until session expires
   */
  secondsRemaining: number;

  /**
   * Callback when user wants to stay logged in
   */
  onStayLoggedIn: () => void;

  /**
   * Callback when user wants to logout
   */
  onLogout: () => void;
}

/**
 * Format seconds as MM:SS
 */
function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Session Timeout Dialog
 *
 * Warns user before session expires and allows them to renew or logout
 *
 * @example
 * ```tsx
 * <SessionTimeoutDialog
 *   open={showWarning}
 *   secondsRemaining={60}
 *   onStayLoggedIn={renewSession}
 *   onLogout={logout}
 * />
 * ```
 */
export function SessionTimeoutDialog({
  open,
  secondsRemaining,
  onStayLoggedIn,
  onLogout,
}: SessionTimeoutDialogProps) {
  // Auto-logout when time expires
  useEffect(() => {
    if (open && secondsRemaining <= 0) {
      onLogout();
    }
  }, [open, secondsRemaining, onLogout]);

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        className="sm:max-w-md"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-yellow-500/10">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
            </div>
            <DialogTitle>Session Expiring Soon</DialogTitle>
          </div>
          <DialogDescription className="pt-4">
            Your session will expire due to inactivity. You will be logged out
            automatically unless you choose to stay logged in.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-center gap-3 rounded-lg border border-border bg-muted/50 p-6">
          <Clock className="h-6 w-6 text-muted-foreground" />
          <div className="text-center">
            <div className="text-3xl font-mono font-bold tabular-nums">
              {formatTime(secondsRemaining)}
            </div>
            <div className="text-sm text-muted-foreground">Time remaining</div>
          </div>
        </div>

        <DialogFooter className="flex-row gap-2 sm:justify-between">
          <Button
            variant="outline"
            onClick={onLogout}
            className="flex-1 sm:flex-none"
          >
            Logout Now
          </Button>
          <Button
            onClick={onStayLoggedIn}
            className="flex-1 sm:flex-none"
            autoFocus
          >
            Stay Logged In
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
