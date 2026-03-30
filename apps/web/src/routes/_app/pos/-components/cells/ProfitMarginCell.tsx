import { MonoText } from "@/components/primitives";
import { formatCurrency } from "@/lib/constants";
import { cva, type VariantProps } from "class-variance-authority";
import type { CartItem } from "@meditrack/schema";

// CVA variants for profit margin colors
const marginVariants = cva("text-[10px] font-bold font-mono", {
  variants: {
    level: {
      excellent: "text-green-500",
      good: "text-blue-400",
      fair: "text-yellow-400",
      low: "text-orange-400",
      negative: "text-red-500",
    },
  },
  defaultVariants: {
    level: "fair",
  },
});

// Margin level thresholds configuration
const MARGIN_THRESHOLDS = [
  { threshold: 50, level: "excellent" as const },
  { threshold: 30, level: "good" as const },
  { threshold: 15, level: "fair" as const },
  { threshold: 0, level: "low" as const },
] as const;

interface ProfitMarginCellProps {
  item: CartItem;
}

export function ProfitMarginCell({ item }: ProfitMarginCellProps) {
  if (!item.purchasePrice) {
    return (
      <MonoText
        size="xs"
        className="text-[10px] text-center text-muted-foreground"
      >
        —
      </MonoText>
    );
  }

  // Calculate effective selling price after discount
  let effectivePrice = item.price;
  if (item.discountType && item.discountValue) {
    if (item.discountType === "PERCENT") {
      effectivePrice = item.price * (1 - item.discountValue / 100);
    } else {
      effectivePrice = item.price - item.discountValue / item.unitQuantity;
    }
  }

  // Calculate profit margin percentage (profit / cost)
  const profit = effectivePrice - item.purchasePrice;
  const profitMargin = (profit / item.purchasePrice) * 100;

  // Determine margin level using config
  const marginLevel: VariantProps<typeof marginVariants>["level"] =
    MARGIN_THRESHOLDS.find((config) => profitMargin >= config.threshold)
      ?.level || "negative";

  return (
    <div className="flex items-center gap-1">
      <MonoText size="xs" className={marginVariants({ level: marginLevel })}>
        {profitMargin.toFixed(1)}%
      </MonoText>
      <MonoText
        size="xs"
        className="text-[8px] text-muted-foreground font-mono"
      >
        ({profit >= 0 ? "+" : ""}
        {formatCurrency(profit)})
      </MonoText>
    </div>
  );
}
