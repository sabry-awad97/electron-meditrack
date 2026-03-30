import { cva, type VariantProps } from "class-variance-authority";

/**
 * Status badge variants for job/task status indicators
 */
export const statusBadgeVariants = cva(
  "text-[9px] px-1.5 py-0.5 rounded-[10px] font-mono",
  {
    variants: {
      status: {
        running: "bg-[rgba(0,229,160,0.15)]",
        idle: "bg-[rgba(107,122,141,0.15)]",
        error: "bg-[rgba(255,71,87,0.15)]",
        completed: "bg-[rgba(77,221,255,0.15)] text-[#4dddff]",
      },
    },
    defaultVariants: {
      status: "idle",
    },
  },
);

/**
 * Mono text variants for code-like text
 */
export const monoTextVariants = cva("font-mono", {
  variants: {
    size: {
      xs: "text-[9px]",
      sm: "text-[10px]",
      base: "text-[11px]",
      md: "text-xs",
    },
    color: {
      muted: "",
      dim: "",
      primary: "",
      green: "",
      orange: "",
      purple: "",
      warning: "",
      danger: "",
    },
    uppercase: {
      true: "uppercase tracking-[3px]",
    },
  },
  defaultVariants: {
    size: "base",
    color: "muted",
  },
});

/**
 * Field tag variants for selector builder tags
 */
export const fieldTagVariants = cva(
  "font-mono text-[11px] px-2.5 py-1.5 rounded border",
  {
    variants: {
      color: {
        purple: "border-[rgba(124,106,247,0.3)]",
        green: "border-[rgba(0,229,160,0.3)]",
        orange: "border-[rgba(255,107,53,0.3)]",
        yellow: "border-[rgba(255,211,42,0.3)]",
      },
    },
    defaultVariants: {
      color: "purple",
    },
  },
);

/**
 * Export types for component props
 */
export type StatusBadgeVariants = VariantProps<typeof statusBadgeVariants>;
export type MonoTextVariants = VariantProps<typeof monoTextVariants>;
export type FieldTagVariants = VariantProps<typeof fieldTagVariants>;
