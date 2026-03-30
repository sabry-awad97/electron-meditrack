import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MonoText, StatusBadge } from "@/components/primitives";
import { QuickSwitchForm } from "./QuickSwitchForm";

/**
 * QuickSwitchDialog Component
 *
 * Professional PIN-based user switching dialog for POS environments.
 * Follows WebHarvest design system with dark theme and green accents.
 *
 * Features:
 * - PIN entry with PinPad component
 * - Branch selection
 * - Device info tracking
 * - Error handling with retry
 * - Loading states
 * - Auto-redirect on success
 *
 * Usage:
 * ```tsx
 * <QuickSwitchDialog open={isOpen} onOpenChange={setIsOpen} />
 * ```
 */

interface QuickSwitchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuickSwitchDialog({
  open,
  onOpenChange,
}: QuickSwitchDialogProps) {
  const handleSuccess = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-md"
        style={{
          background: "var(--surface)",
          borderColor: "var(--border-color)",
        }}
      >
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="font-mono text-sm tracking-wider uppercase">
              Quick Switch User
            </DialogTitle>
            <StatusBadge status="idle" className="text-[8px]">
              Secure
            </StatusBadge>
          </div>
          <DialogDescription className="font-mono text-xs">
            Enter your PIN to switch users without logging out
          </DialogDescription>
        </DialogHeader>

        <QuickSwitchForm onSuccess={handleSuccess} />

        {/* Security Notice */}
        <div
          className="p-3 rounded-md border mt-4"
          style={{
            background: "rgba(0, 229, 160, 0.05)",
            borderColor: "rgba(0, 229, 160, 0.2)",
          }}
        >
          <MonoText size="xs" color="muted" className="leading-relaxed">
            🔒 Your session will be securely closed and a new session will be
            created. All activity is logged for security.
          </MonoText>
        </div>
      </DialogContent>
    </Dialog>
  );
}
