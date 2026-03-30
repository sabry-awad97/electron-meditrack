import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MonoText } from "@/components/primitives";
import { formatCurrency } from "@/lib/constants";
import { useProducts, useUnits } from "@meditrack/hooks";
import type { CartItem, ChangeUnitParams } from "@meditrack/schema";

interface UnitSelectorProps {
  cartItem: CartItem;
  onChangeUnit: (params: ChangeUnitParams) => void;
}

export function UnitSelector({ cartItem, onChangeUnit }: UnitSelectorProps) {
  // Fetch product details to get unit configuration
  const { data: products = [] } = useProducts();
  const { data: units = [] } = useUnits();

  const product = products.find((p) => p.id === cartItem.id);

  if (!product?.unitConfig) {
    // No unit configuration, just display the current unit
    return (
      <div className="min-w-[50px] text-center">
        <MonoText size="xs" className="text-[10px]">
          {cartItem.unitName}
        </MonoText>
      </div>
    );
  }

  // Get available enabled units
  const availableUnits = product.unitConfig.conversions
    .filter((c) => c.isEnabled)
    .map((conversion) => {
      const unit = units.find((u) => u.id === conversion.fromUnitId);
      if (!unit) return null;

      const unitPrice = product.price * conversion.factor;

      return {
        id: unit.id,
        name: unit.name,
        abbreviation: unit.abbreviation,
        factor: conversion.factor,
        price: unitPrice,
        isDefault: conversion.isDefault,
      };
    })
    .filter(Boolean);

  const handleUnitChange = (unitId: string) => {
    const newUnit = availableUnits.find((u) => u?.id === unitId);
    if (!newUnit || newUnit.id === cartItem.unitId) return;

    onChangeUnit({
      cartItemId: cartItem.cartItemId,
      newUnitId: newUnit.id,
      newUnitName: newUnit.name,
      newUnitPrice: newUnit.price,
      conversionFactor: newUnit.factor,
    });
  };

  return (
    <Select value={cartItem.unitId} onValueChange={handleUnitChange}>
      <SelectTrigger className="h-7 w-[90px] text-[10px] font-mono border-border hover:border-green-500/50 focus:border-green-500 focus:ring-green-500/20 bg-transparent">
        <SelectValue>
          <span className="text-[10px]">{cartItem.unitName}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        className="bg-[#0d1014] border-green-500/50 p-2"
        align="start"
        side="bottom"
        position="popper"
      >
        {availableUnits.map((unit) => {
          if (!unit) return null;
          const convertedQty = Math.round(cartItem.quantity / unit.factor);

          return (
            <SelectItem
              key={unit.id}
              value={unit.id}
              className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500 data-[state=checked]:bg-[rgba(0,229,160,0.15)] data-[state=checked]:text-green-500 my-1 mx-1 rounded relative [&>span:first-child]:hidden"
            >
              <div className="w-full min-w-[220px] pr-6">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-medium">{unit.name}</span>
                  {unit.isDefault && (
                    <span className="text-[7px] px-1.5 py-0.5 rounded bg-green-500/20 text-green-500">
                      DEFAULT
                    </span>
                  )}
                  {unit.factor > 1 && (
                    <span className="ml-auto text-[9px] bg-muted/20 px-1.5 py-0.5 rounded text-muted-foreground">
                      {unit.factor}×
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-[80px_1fr] gap-2 text-[9px] text-muted-foreground">
                  <span className="whitespace-nowrap">
                    {convertedQty} {unit.abbreviation}
                  </span>
                  <span className="whitespace-nowrap">
                    {formatCurrency(unit.price)}/unit
                  </span>
                </div>
              </div>
              {unit.id === cartItem.unitId && (
                <span className="absolute bottom-1.5 right-2 text-green-500 text-[14px] font-bold">
                  ✓
                </span>
              )}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
