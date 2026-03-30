import { useState } from "react";
import { Key } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { MonoText } from "@/components/primitives";

/**
 * PasswordResetDialog Component
 *
 * Displays a generated temporary password with copy-to-clipboard functionality.
 * Follows WebHarvest design system with professional layout.
 *
 * Features:
 * - Prominent password display with monospace font
 * - One-click copy to clipboard
 * - Visual feedback for copy action
 * - Clear instructions for admin
 * - Professional dark theme with neon green accents
 *
 * @example
 * ```tsx
 * <PasswordResetDialog
 *   isOpen={showDialog}
 *   onClose={() => setShowDialog(false)}
 *   username="john.doe"
 *   password="Kp7#mN4@xR2q"
 * />
 * ```
 */

interface PasswordResetDialogProps {
  isOpen: boolean;
  onClose: () => void;
  username: string;
  password: string;
}

export function PasswordResetDialog({
  isOpen,
  onClose,
  username,
  password,
}: PasswordResetDialogProps) {
  const [copySuccess, setCopySuccess] = useState(false);

  const handleCopyPassword = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      console.error("Failed to copy password:", error);
    }
  };

  const handleClose = () => {
    setCopySuccess(false);
    onClose();
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={handleClose}>
      <AlertDialogContent className="bg-card border-border max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-foreground flex items-center gap-2">
            <Key className="w-5 h-5 text-green-500" />
            Password Reset Successful
          </AlertDialogTitle>
          <AlertDialogDescription className="text-muted-foreground">
            A secure temporary password has been generated for{" "}
            <span className="font-mono text-foreground">@{username}</span>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4 py-4">
          {/* Password Display */}
          <div className="space-y-2">
            <MonoText size="xs" color="muted" uppercase className="text-[9px]">
              Temporary Password
            </MonoText>
            <div className="relative">
              <div className="bg-muted/20 border border-border rounded-md p-4 font-mono text-lg text-center tracking-wider text-green-500 select-all">
                {password}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopyPassword}
                className="absolute top-2 right-2 h-8 w-8 p-0 hover:bg-green-500/10"
                aria-label="Copy password to clipboard"
              >
                {copySuccess ? (
                  <span className="text-green-500 text-xs">✓</span>
                ) : (
                  <span className="text-muted-foreground text-xs">📋</span>
                )}
              </Button>
            </div>
            {copySuccess && (
              <p className="text-xs text-green-500 text-center font-mono">
                Copied to clipboard!
              </p>
            )}
          </div>

          {/* Instructions */}
          <div className="bg-muted/10 border border-border rounded-md p-4 space-y-2">
            <MonoText size="xs" color="muted" uppercase className="text-[9px]">
              Important Instructions
            </MonoText>
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-green-500 mt-0.5">•</span>
                <span>
                  Provide this password to the user through a secure channel
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500 mt-0.5">•</span>
                <span>User must change password on next login</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500 mt-0.5">•</span>
                <span>
                  This password will not be shown again after closing this
                  dialog
                </span>
              </li>
            </ul>
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogAction
            onClick={handleClose}
            className="bg-primary text-primary-foreground hover:bg-primary/90 font-mono text-[10px] uppercase"
          >
            I've Saved the Password
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
