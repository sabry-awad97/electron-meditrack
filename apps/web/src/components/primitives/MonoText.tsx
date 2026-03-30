import { monoTextVariants, type MonoTextVariants } from "./variants";
import { cn } from "@/lib/utils";

interface MonoTextProps extends MonoTextVariants {
  children: React.ReactNode;
  className?: string;
  as?: "span" | "div" | "p";
}

const colorMap = {
  muted: "var(--text-muted)",
  dim: "var(--text-dim)",
  primary: "var(--text-primary)",
  green: "var(--accent-green)",
  orange: "var(--accent-orange)",
  purple: "var(--accent-purple)",
  warning: "var(--warning)",
  danger: "var(--danger)",
};

export function MonoText({
  size,
  color = "muted",
  uppercase,
  children,
  className,
  as: Component = "span",
}: MonoTextProps) {
  const colorStyle = color ? { color: colorMap[color] } : {};

  return (
    <Component
      className={cn(monoTextVariants({ size, uppercase }), className)}
      style={colorStyle}
    >
      {children}
    </Component>
  );
}
