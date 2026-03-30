import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { MonoText } from "@/components/primitives";
import { useProducts, orpc } from "@meditrack/hooks";
import type { ProductWithRelations } from "@meditrack/schema";

interface SKUInputProps {
  onProductScanned: (
    product: ProductWithRelations,
    baseQuantity: number,
    unitId: string,
    unitQuantity: number,
    batchId?: string,
    batchNumber?: string,
    expiryDate?: Date,
    purchasePrice?: number,
  ) => void;
}

export function SKUInput({ onProductScanned }: SKUInputProps) {
  const [skuValue, setSKUValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: products = [] } = useProducts();

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSKUSubmit = async (sku: string) => {
    if (!sku.trim()) return;

    setError(null);

    // Search for product by SKU, barcode, or ID
    const product = products.find(
      (p) => p.sku === sku || p.barcode === sku || p.id === sku,
    );

    if (!product) {
      setError(`Product not found: ${sku}`);
      setTimeout(() => setError(null), 3000);
      setSKUValue("");
      return;
    }

    // Get default unit (base unit or first enabled unit)
    const defaultConversion = product.unitConfig?.conversions.find(
      (c) => c.isDefault,
    );
    const unitId = defaultConversion?.fromUnitId || product.id;
    const conversionFactor = defaultConversion?.factor || 1;

    // Get first active batch (FEFO - First Expiry First Out)
    try {
      const batches = await orpc.batches.getActiveByProductId.call(product.id);

      const firstBatch = batches[0];

      if (firstBatch) {
        onProductScanned(
          product,
          conversionFactor, // base quantity
          unitId,
          1, // unit quantity (1 unit)
          firstBatch.id,
          firstBatch.batchNumber,
          firstBatch.expiryDate,
          firstBatch.purchasePrice,
        );
      } else {
        // No batch available, add without batch info
        onProductScanned(product, conversionFactor, unitId, 1);
      }

      setSKUValue("");
      inputRef.current?.focus();
    } catch (err) {
      setError("Error fetching batch information");
      setTimeout(() => setError(null), 3000);
      setSKUValue("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSKUSubmit(skuValue);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <Input
            ref={inputRef}
            type="text"
            value={skuValue}
            onChange={(e) => setSKUValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Scan barcode or enter SKU/NDC..."
            className="font-mono text-[11px] h-9 bg-card border-border focus:border-green-500 focus:ring-green-500/20"
            autoComplete="off"
            autoFocus
          />
        </div>
        <MonoText
          size="xs"
          color="muted"
          className="text-[9px] whitespace-nowrap"
        >
          🔍 Scan or Type
        </MonoText>
      </div>

      {error && (
        <div className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/30 rounded-md">
          <span className="text-red-500 text-[11px]">⚠️</span>
          <MonoText size="xs" className="text-[10px] text-red-500">
            {error}
          </MonoText>
        </div>
      )}
    </div>
  );
}
