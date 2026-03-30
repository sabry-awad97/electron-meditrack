import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MonoText } from "@/components/primitives";
import { formatCurrency } from "@/lib/constants";
import {
  useActiveBatchesByProduct,
  useProducts,
  useUnits,
} from "@meditrack/hooks";
import type {
  CartItem,
  ProductBatch,
  ChangeBatchParams,
} from "@meditrack/schema";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// CVA variants for expiry status
const expiryVariants = cva("text-[10px] font-mono", {
  variants: {
    status: {
      expired: "text-red-500 font-bold",
      expiring: "text-orange-500",
      good: "text-muted-foreground",
    },
  },
  defaultVariants: {
    status: "good",
  },
});

// CVA variants for batch item expiry display
const batchExpiryVariants = cva("text-[9px] font-mono", {
  variants: {
    status: {
      expired: "text-red-500 font-bold",
      expiring: "text-orange-500",
      good: "text-muted-foreground",
    },
  },
  defaultVariants: {
    status: "good",
  },
});

interface BatchSelectorProps {
  cartItem: CartItem;
  onChangeBatch: (params: ChangeBatchParams) => void;
}

export function BatchSelector({ cartItem, onChangeBatch }: BatchSelectorProps) {
  // Fetch available batches for this product
  const { data: batches = [] } = useActiveBatchesByProduct(cartItem.id);
  const { data: products = [] } = useProducts();
  const { data: units = [] } = useUnits();

  const product = products.find((p) => p.id === cartItem.id);

  // Get available units for this product
  const availableUnits =
    product?.unitConfig?.conversions
      .filter((c) => c.isEnabled)
      .map((conversion) => {
        const unit = units.find((u) => u.id === conversion.fromUnitId);
        return unit
          ? {
              id: unit.id,
              name: unit.name,
              abbreviation: unit.abbreviation,
              factor: conversion.factor,
            }
          : null;
      })
      .filter(Boolean)
      .sort((a, b) => (b?.factor || 0) - (a?.factor || 0)) || []; // Sort by factor descending (largest first)

  // Helper to determine expiry status
  const getExpiryStatus = (
    expiryDate: Date,
  ): "expired" | "expiring" | "good" => {
    const now = new Date();
    const daysUntilExpiry = Math.floor(
      (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (expiryDate < now) return "expired";
    if (daysUntilExpiry <= 90) return "expiring";
    return "good";
  };

  // Helper to get expiry icon
  const getExpiryIcon = (status: "expired" | "expiring" | "good"): string => {
    if (status === "expired") return "❌";
    if (status === "expiring") return "⚠️";
    return "✔️";
  };

  const handleBatchChange = (batchId: string) => {
    const batch = batches.find((b: ProductBatch) => b.id === batchId);
    if (!batch || batch.id === cartItem.batchId) return;

    onChangeBatch({
      cartItemId: cartItem.cartItemId,
      newBatchId: batch.id,
      newBatchNumber: batch.batchNumber,
      newExpiryDate: batch.expiryDate.toISOString(),
      newPurchasePrice: batch.purchasePrice,
    });
  };

  // If no batches available, show disabled state
  if (batches.length === 0) {
    return (
      <div className="flex flex-col gap-0.5">
        <MonoText size="xs" color="muted" className="text-[10px]">
          No batches
        </MonoText>
      </div>
    );
  }

  // If no batch selected, show warning (should not happen with auto-selection)
  if (!cartItem.batchNumber) {
    return (
      <div className="flex flex-col gap-0.5">
        <MonoText size="xs" className="text-[10px] text-orange-500">
          ⚠️ No batch
        </MonoText>
      </div>
    );
  }

  // Batch is selected, show current batch with ability to change
  const currentExpiryDate = cartItem.expiryDate
    ? new Date(cartItem.expiryDate)
    : null;
  const currentExpiryStatus = currentExpiryDate
    ? getExpiryStatus(currentExpiryDate)
    : "good";
  const currentExpiryIcon = getExpiryIcon(currentExpiryStatus);

  return (
    <Select
      value={cartItem.batchId || undefined}
      onValueChange={handleBatchChange}
    >
      <SelectTrigger className="h-auto w-[90px] border-border hover:border-green-500/50 focus:border-green-500 focus:ring-green-500/20 bg-transparent px-2 py-1.5">
        <SelectValue>
          {currentExpiryDate && (
            <span className={expiryVariants({ status: currentExpiryStatus })}>
              {currentExpiryStatus !== "good" && `${currentExpiryIcon} `}
              {String(currentExpiryDate.getMonth() + 1).padStart(2, "0")}/
              {currentExpiryDate.getFullYear()}
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        className="bg-[#0d1014] border-border px-2 py-2 min-w-[500px]"
        align="start"
        side="bottom"
        sideOffset={4}
        position="popper"
      >
        {/* Table Header - Two Rows */}
        <div className="bg-[#0d1014] border-b border-border sticky top-0 mb-1">
          {/* First Header Row */}
          <div
            className="grid gap-2 px-2 py-1.5 border-b border-border"
            style={{
              gridTemplateColumns: `120px 100px ${availableUnits.length * 50}px 80px 1fr`,
            }}
          >
            <MonoText
              size="xs"
              color="muted"
              uppercase
              className="text-[8px] tracking-[1.5px]"
            >
              Batch
            </MonoText>
            <MonoText
              size="xs"
              color="muted"
              uppercase
              className="text-[8px] tracking-[1.5px]"
            >
              Expiry
            </MonoText>
            <MonoText
              size="xs"
              color="muted"
              uppercase
              className="text-[8px] tracking-[1.5px] text-center"
            >
              Stock
            </MonoText>
            <MonoText
              size="xs"
              color="muted"
              uppercase
              className="text-[8px] tracking-[1.5px] text-right"
            >
              Cost
            </MonoText>
            <MonoText
              size="xs"
              color="muted"
              uppercase
              className="text-[8px] tracking-[1.5px]"
            >
              Supplier
            </MonoText>
          </div>

          {/* Second Header Row - Unit Abbreviations */}
          <div
            className="grid gap-2 px-2 py-1"
            style={{
              gridTemplateColumns: `120px 100px ${availableUnits.map(() => "50px").join(" ")} 80px 1fr`,
            }}
          >
            <div></div>
            <div></div>
            {availableUnits.map((unit) => (
              <MonoText
                key={unit?.id}
                size="xs"
                color="muted"
                className="text-[7px] text-center font-bold"
              >
                {unit?.abbreviation}
              </MonoText>
            ))}
            <div></div>
            <div></div>
          </div>
        </div>

        {/* Batch Items */}
        {batches.map((batch: ProductBatch) => {
          const expiryDate = new Date(batch.expiryDate);
          const batchExpiryStatus = getExpiryStatus(expiryDate);
          const batchExpiryIcon = getExpiryIcon(batchExpiryStatus);
          const batchIsExpired = batchExpiryStatus === "expired";

          // Calculate stock in each unit
          const stockInUnits = availableUnits.map((unit) => {
            if (!unit) return 0;
            return Math.floor(batch.quantity / unit.factor);
          });

          return (
            <SelectItem
              key={batch.id}
              value={batch.id}
              disabled={batchIsExpired}
              className="font-mono text-[10px] cursor-pointer hover:bg-[rgba(0,229,160,0.05)] focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500 data-[state=checked]:bg-[rgba(0,229,160,0.15)] data-[state=checked]:text-green-500 my-1 rounded data-disabled:opacity-50 data-disabled:cursor-not-allowed px-2 py-1.5"
            >
              <div
                className="grid gap-2 w-full pr-8"
                style={{
                  gridTemplateColumns: `120px 100px ${availableUnits.map(() => "50px").join(" ")} 80px 1fr`,
                }}
              >
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-medium font-mono">
                    {batch.batchNumber}
                  </span>
                  {batchIsExpired && (
                    <span className="text-[7px] px-1 py-0.5 rounded bg-red-500/20 text-red-500 font-mono uppercase tracking-[0.5px]">
                      EXP
                    </span>
                  )}
                </div>
                <span
                  className={batchExpiryVariants({ status: batchExpiryStatus })}
                >
                  {batchExpiryIcon} {expiryDate.toLocaleDateString()}
                </span>
                {stockInUnits.map((stock, index) => (
                  <span
                    key={index}
                    className="text-[9px] text-center text-muted-foreground font-mono"
                  >
                    {stock}
                  </span>
                ))}
                <span className="text-[9px] text-right text-muted-foreground font-mono">
                  {formatCurrency(batch.purchasePrice)}
                </span>
                <span className="text-[9px] text-muted-foreground truncate font-mono">
                  {batch.supplier || "—"}
                </span>
              </div>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
