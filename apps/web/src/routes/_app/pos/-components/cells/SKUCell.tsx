import { useState } from "react";
import { motion } from "motion/react";
import { Copy, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { useScanProduct } from "@meditrack/hooks";
import type {
  AddProductInputParams,
  RemoveItemParams,
} from "@meditrack/schema";
import { calculateProductStock } from "@meditrack/schema";

interface SKUCellProps {
  sku: string;
  cartItemId: string;
  onRemoveItem: (params: RemoveItemParams) => void;
  onAddProduct: (params: AddProductInputParams) => void;
}

export function SKUCell({
  sku,
  cartItemId,
  onRemoveItem,
  onAddProduct,
}: SKUCellProps) {
  const { copied, copy } = useCopyToClipboard();
  const [isEditing, setIsEditing] = useState(false);
  const [skuValue, setSkuValue] = useState(sku);
  const scanProduct = useScanProduct();

  const handleSubmit = async () => {
    if (!skuValue.trim() || skuValue === sku) {
      setSkuValue(sku);
      setIsEditing(false);
      return;
    }

    try {
      // Scan for the new product
      const result = await scanProduct.mutateAsync(skuValue);

      if (!result) {
        // Product not found, reset
        setSkuValue(sku);
        setIsEditing(false);
        return;
      }

      const { product, batch } = result;

      // Get default unit
      const defaultConversion = product.unitConfig?.conversions.find(
        (c) => c.isDefault,
      );
      const unitId = defaultConversion?.fromUnitId || product.id;
      const conversionFactor = defaultConversion?.factor || 1;

      // Remove the old item
      onRemoveItem({ cartItemId });

      // Add the new product
      onAddProduct({
        product,
        baseQuantity: conversionFactor,
        unitId,
        unitQuantity: 1,
        baseStock: calculateProductStock(product.branchInventory),
        locationCode: null,
        companyName: null,
        notes: product.notes,
        batchId: batch?.id || null,
        batchNumber: batch?.batchNumber || null,
        expiryDate: batch?.expiryDate?.toISOString() || null,
        purchasePrice: batch?.purchasePrice
          ? batch.purchasePrice * conversionFactor
          : null,
        basePurchasePrice: batch?.purchasePrice || null,
        discountType: null,
        discountValue: null,
        priority: null,
      });

      setIsEditing(false);
    } catch (error) {
      console.error("Error scanning product:", error);
      setSkuValue(sku);
      setIsEditing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setSkuValue(sku);
      setIsEditing(false);
    }
  };

  const handleBlur = () => {
    setSkuValue(sku);
    setIsEditing(false);
  };

  return (
    <div className="flex-1 min-w-0 group">
      <div className="relative w-full" title={sku}>
        <Input
          readOnly={!isEditing}
          value={skuValue}
          onChange={(e) => setSkuValue(e.target.value)}
          onFocus={() => setIsEditing(true)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="text-[9px] h-6 px-2 pr-8 py-0 border-0 bg-transparent hover:bg-transparent focus:bg-transparent cursor-text whitespace-nowrap overflow-hidden text-ellipsis w-full text-muted-foreground font-mono"
        />
        {!isEditing && (
          <motion.button
            onClick={() => copy(sku)}
            className="absolute right-1 top-1/2 -translate-y-1/2 h-5 w-5 flex items-center justify-center rounded hover:bg-slate-700/50 text-muted-foreground hover:text-green-500 transition-colors opacity-0 group-hover:opacity-100"
            whileTap={{ scale: 0.9 }}
            animate={copied ? { scale: [1, 1.2, 1] } : {}}
            transition={{ duration: 0.2 }}
          >
            {copied ? (
              <Check className="h-3 w-3 text-green-500" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
          </motion.button>
        )}
      </div>
    </div>
  );
}
