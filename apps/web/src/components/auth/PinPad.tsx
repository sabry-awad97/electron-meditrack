import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { MonoText } from "@/components/primitives";
import { DeleteIcon } from "lucide-react";

/**
 * PinPad Component
 *
 * Professional PIN entry interface for quick user switching.
 * Follows WebHarvest design system with dark theme and green accents.
 *
 * Features:
 * - 4-6 digit PIN entry
 * - Masked display with dots
 * - Numeric keypad (0-9)
 * - Backspace and clear functionality
 * - Error state handling
 * - Keyboard support
 */

const pinPadVariants = cva("flex flex-col gap-4 w-full max-w-xs mx-auto", {
  variants: {
    size: {
      default: "gap-4",
      sm: "gap-3",
      lg: "gap-6",
    },
  },
  defaultVariants: {
    size: "default",
  },
});

interface PinPadProps extends VariantProps<typeof pinPadVariants> {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  maxLength?: number;
  error?: string | null;
  disabled?: boolean;
  className?: string;
}

const PinPad = React.forwardRef<HTMLDivElement, PinPadProps>(
  (
    {
      className,
      size,
      value,
      onChange,
      onSubmit,
      maxLength = 6,
      error,
      disabled = false,
      ...props
    },
    ref,
  ) => {
    const handleNumberClick = (num: number) => {
      if (disabled || value.length >= maxLength) return;
      const newValue = value + num.toString();
      onChange(newValue);

      // Auto-submit when max length reached
      if (newValue.length === maxLength && onSubmit) {
        setTimeout(() => onSubmit(), 100);
      }
    };

    const handleBackspace = () => {
      if (disabled || value.length === 0) return;
      onChange(value.slice(0, -1));
    };

    const handleClear = () => {
      if (disabled) return;
      onChange("");
    };

    // Keyboard support
    React.useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (disabled) return;

        if (e.key >= "0" && e.key <= "9") {
          e.preventDefault();
          handleNumberClick(parseInt(e.key));
        } else if (e.key === "Backspace") {
          e.preventDefault();
          handleBackspace();
        } else if (e.key === "Escape") {
          e.preventDefault();
          handleClear();
        } else if (e.key === "Enter" && value.length >= 4 && onSubmit) {
          e.preventDefault();
          onSubmit();
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }, [value, disabled, onSubmit]);

    return (
      <div
        ref={ref}
        className={cn(pinPadVariants({ size }), className)}
        {...props}
      >
        {/* PIN Display */}
        <div className="flex flex-col gap-2">
          <div
            className="flex items-center justify-center gap-2 h-12 rounded-md border"
            style={{
              background: "var(--surface2)",
              borderColor: error ? "var(--danger)" : "var(--border-color)",
            }}
          >
            {Array.from({ length: maxLength }).map((_, i) => (
              <div
                key={i}
                className="w-3 h-3 rounded-full transition-all duration-200"
                style={{
                  background:
                    i < value.length
                      ? "var(--accent-green)"
                      : "var(--border-color)",
                  boxShadow:
                    i < value.length
                      ? "0 0 8px rgba(0, 229, 160, 0.4)"
                      : "none",
                }}
              />
            ))}
          </div>

          {/* Error Message */}
          {error && (
            <MonoText size="xs" color="danger" className="text-center">
              {error}
            </MonoText>
          )}

          {/* Helper Text */}
          {!error && (
            <MonoText size="xs" color="muted" className="text-center">
              Enter {maxLength}-digit PIN
            </MonoText>
          )}
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <Button
              key={num}
              type="button"
              variant="outline"
              size="lg"
              onClick={() => handleNumberClick(num)}
              disabled={disabled || value.length >= maxLength}
              className="h-12 text-base font-mono font-medium hover:bg-accent/10 hover:border-accent transition-all"
              style={{
                background: "var(--surface)",
                borderColor: "var(--border-color)",
                color: "var(--text-primary)",
              }}
            >
              {num}
            </Button>
          ))}

          {/* Clear Button */}
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={handleClear}
            disabled={disabled || value.length === 0}
            className="h-12 text-xs font-mono uppercase tracking-wider hover:bg-destructive/10 hover:text-destructive"
          >
            Clear
          </Button>

          {/* Zero Button */}
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => handleNumberClick(0)}
            disabled={disabled || value.length >= maxLength}
            className="h-12 text-base font-mono font-medium hover:bg-accent/10 hover:border-accent transition-all"
            style={{
              background: "var(--surface)",
              borderColor: "var(--border-color)",
              color: "var(--text-primary)",
            }}
          >
            0
          </Button>

          {/* Backspace Button */}
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={handleBackspace}
            disabled={disabled || value.length === 0}
            className="h-12 hover:bg-muted/50"
          >
            <DeleteIcon className="w-5 h-5" />
          </Button>
        </div>

        {/* Keyboard Hint */}
        <MonoText size="xs" color="dim" className="text-center">
          Use keyboard or tap numbers • ESC to clear
        </MonoText>
      </div>
    );
  },
);

PinPad.displayName = "PinPad";

export { PinPad, pinPadVariants };
