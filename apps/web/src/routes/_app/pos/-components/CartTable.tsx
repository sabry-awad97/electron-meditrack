import { MonoText } from "@/components/primitives";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { useEventListener } from "@/hooks/useEventListener";

import { formatCurrency } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useScanProduct } from "@meditrack/hooks";
import type {
  AddProductInputParams,
  ApplyDiscountParams,
  CartItem,
  ChangeBatchParams,
  ChangeUnitParams,
  RemoveDiscountParams,
  RemoveItemParams,
  SetPriorityParams,
  UpdateNoteParams,
  UpdateQuantityParams,
} from "@meditrack/schema";
import { calculateProductStock } from "@meditrack/schema";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { BatchSelector } from "./BatchSelector";
import { NotesCell, ProductNameCell, ProfitMarginCell, SKUCell } from "./cells";
import { UnitSelector } from "./UnitSelector";

interface CartTableProps {
  items: CartItem[];
  onUpdateQuantity: (params: UpdateQuantityParams) => void;
  onChangeUnit: (params: ChangeUnitParams) => void;
  onChangeBatch: (params: ChangeBatchParams) => void;
  onRemoveItem: (params: RemoveItemParams) => void;
  onAddProduct: (params: AddProductInputParams) => void;
  onApplyDiscount: (params: ApplyDiscountParams) => void;
  onRemoveDiscount: (params: RemoveDiscountParams) => void;
  onSetPriority: (params: SetPriorityParams) => void;
  onUpdateNote: (params: UpdateNoteParams) => void;
}

export function CartTable({
  items,
  onUpdateQuantity,
  onChangeUnit,
  onChangeBatch,
  onRemoveItem,
  onAddProduct,
  onApplyDiscount,
  onRemoveDiscount,
  onSetPriority,
  onUpdateNote,
}: CartTableProps) {
  const [showNewRow, setShowNewRow] = useState(false);
  const [skuValue, setSKUValue] = useState("");
  const skuInputRef = useRef<HTMLInputElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const [editingDiscountId, setEditingDiscountId] = useState<string | null>(
    null,
  );
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">(
    "PERCENT",
  );
  const [discountValue, setDiscountValue] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteValue, setNoteValue] = useState("");
  const [showNoteDialog, setShowNoteDialog] = useState(false);

  const scanProduct = useScanProduct();

  // Insert key: Show new row for scanning (native event listener)
  useEventListener("keydown", (e) => {
    if (e.key === "Insert") {
      e.preventDefault();
      setShowNewRow(true);
      setSKUValue("");
      setTimeout(() => skuInputRef.current?.focus(), 50);
    }
  });

  // Auto-focus SKU input when new row is shown
  useEffect(() => {
    if (showNewRow && skuInputRef.current) {
      skuInputRef.current.focus();
    }
  }, [showNewRow]);

  const handleSKUSubmit = async (sku: string) => {
    if (!sku.trim()) return;

    try {
      // Use the mutation hook to scan product with best batch
      const result = await scanProduct.mutateAsync(sku);

      if (!result) {
        // Product not found
        setSKUValue("");
        skuInputRef.current?.focus();
        return;
      }

      const { product, batch } = result;

      // Get default unit
      const defaultConversion = product.unitConfig?.conversions.find(
        (c) => c.isDefault,
      );
      const unitId = defaultConversion?.fromUnitId || product.id;
      const conversionFactor = defaultConversion?.factor || 1;

      // Add product with automatically selected batch (if available)
      onAddProduct({
        product,
        baseQuantity: conversionFactor,
        unitId,
        unitQuantity: 1,
        baseStock: calculateProductStock(product.branchInventory),
        locationCode: null, // Will be resolved by parent component
        companyName: null, // Will be resolved by parent component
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
    } catch (error) {
      console.error("Error scanning product:", error);
      setSKUValue("");
      skuInputRef.current?.focus();
      return;
    }

    // Reset and hide new row
    setSKUValue("");
    setShowNewRow(false);
  };

  const handleSKUKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSKUSubmit(skuValue);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setShowNewRow(false);
      setSKUValue("");
    }
  };

  const columns: ColumnDef<CartItem>[] = [
    {
      id: "sku",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            SKU
          </MonoText>
        </div>
      ),
      cell: ({ row }) => (
        <SKUCell
          sku={row.original.sku}
          cartItemId={row.original.cartItemId}
          onRemoveItem={onRemoveItem}
          onAddProduct={onAddProduct}
        />
      ),
    },
    {
      accessorKey: "name",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Product
          </MonoText>
        </div>
      ),
      cell: ({ row }) => <ProductNameCell name={row.original.name} />,
    },
    {
      id: "unit",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Unit
          </MonoText>
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex items-center justify-center">
          <UnitSelector cartItem={row.original} onChangeUnit={onChangeUnit} />
        </div>
      ),
    },
    {
      accessorKey: "batchNumber",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Batch/Expiry
          </MonoText>
        </div>
      ),
      cell: ({ row }) => {
        if (!row.original.batchNumber) {
          return (
            <BatchSelector
              cartItem={row.original}
              onChangeBatch={onChangeBatch}
            />
          );
        }

        return (
          <BatchSelector
            cartItem={row.original}
            onChangeBatch={onChangeBatch}
          />
        );
      },
    },
    {
      accessorKey: "unitQuantity",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Qty
          </MonoText>
        </div>
      ),
      cell: ({ row }) => {
        const [quantity, setQuantity] = React.useState(
          row.original.unitQuantity.toString(),
        );

        const handleQuantityChange = (value: string) => {
          setQuantity(value);
        };

        const handleQuantityBlur = () => {
          const newQuantity = parseFloat(quantity);
          if (!isNaN(newQuantity) && newQuantity > 0) {
            const delta = newQuantity - row.original.unitQuantity;
            if (delta !== 0) {
              onUpdateQuantity({
                cartItemId: row.original.cartItemId,
                delta,
              });
            }
          } else {
            // Reset to original value if invalid
            setQuantity(row.original.unitQuantity.toString());
          }
        };

        const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
          if (e.key === "Enter") {
            e.currentTarget.blur();
          }
        };

        // Update local state when row data changes
        React.useEffect(() => {
          setQuantity(row.original.unitQuantity.toString());
        }, [row.original.unitQuantity]);

        return (
          <div className="flex items-center justify-center">
            <Input
              type="text"
              inputMode="decimal"
              value={quantity}
              onChange={(e) => handleQuantityChange(e.target.value)}
              onBlur={handleQuantityBlur}
              onKeyDown={handleKeyDown}
              className="h-6 w-16 text-[11px] font-mono text-center px-1 py-0 bg-transparent border border-border hover:border-green-500/50 focus:border-green-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>
        );
      },
    },
    {
      id: "stock",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Stock
          </MonoText>
        </div>
      ),
      cell: ({ row }) => {
        const item = row.original;

        // Get the conversion factor from the unit configuration
        // quantity = unitQuantity * conversionFactor
        const conversionFactor = item.quantity / item.unitQuantity;

        // Calculate available stock in current unit (keep decimals for accuracy)
        const stockInUnit = item.baseStock / conversionFactor;

        // Determine color based on absolute stock level
        const isLowStock = stockInUnit <= 10;
        const isVeryLowStock = stockInUnit <= 5;

        const stockColor = isVeryLowStock
          ? "text-red-500"
          : isLowStock
            ? "text-orange-500"
            : "text-green-500";

        // Format stock: show decimal if not a whole number, otherwise show integer
        const stockDisplay =
          stockInUnit % 1 === 0
            ? stockInUnit.toString()
            : stockInUnit.toFixed(1);

        return (
          <MonoText
            size="xs"
            className={`text-[10px] text-right font-bold ${stockColor}`}
          >
            {stockDisplay}
          </MonoText>
        );
      },
    },
    {
      accessorKey: "price",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Unit Price
          </MonoText>
        </div>
      ),
      cell: ({ row }) => (
        <MonoText
          size="xs"
          className="text-[10px] text-right text-muted-foreground"
        >
          {formatCurrency(row.original.price)}
        </MonoText>
      ),
    },
    {
      accessorKey: "purchasePrice",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Cost
          </MonoText>
        </div>
      ),
      cell: ({ row }) => {
        if (!row.original.purchasePrice) {
          return (
            <MonoText
              size="xs"
              className="text-[10px] text-right text-muted-foreground"
            >
              —
            </MonoText>
          );
        }

        return (
          <MonoText
            size="xs"
            className="text-[10px] text-right text-muted-foreground"
          >
            {formatCurrency(row.original.purchasePrice)}
          </MonoText>
        );
      },
    },
    {
      id: "profitMargin",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Margin
          </MonoText>
        </div>
      ),
      cell: ({ row }) => <ProfitMarginCell item={row.original} />,
    },
    {
      id: "discount",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Discount
          </MonoText>
        </div>
      ),
      cell: ({ row }) => {
        const item = row.original;
        const isEditing = editingDiscountId === item.cartItemId;

        // Calculate discount amount
        let discountAmount = 0;
        if (item.discountType && item.discountValue) {
          if (item.discountType === "PERCENT") {
            discountAmount =
              (item.price * item.unitQuantity * item.discountValue) / 100;
          } else {
            discountAmount = item.discountValue;
          }
        }

        if (isEditing) {
          return (
            <div className="flex items-center gap-1 justify-center">
              <Input
                type="text"
                inputMode="decimal"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder="0"
                className="h-7 w-16 text-[10px] font-mono text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const value = parseFloat(discountValue);
                    if (!isNaN(value) && value > 0) {
                      onApplyDiscount({
                        cartItemId: item.cartItemId,
                        discountType,
                        discountValue: value,
                      });
                    }
                    setEditingDiscountId(null);
                    setDiscountValue("");
                  } else if (e.key === "Escape") {
                    setEditingDiscountId(null);
                    setDiscountValue("");
                  }
                }}
              />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 text-[10px] hover:bg-[rgba(0,229,160,0.1)]"
                  >
                    {discountType === "PERCENT" ? "%" : "E£"}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="center"
                  className="w-36 bg-[#0d1014] border-border"
                >
                  <DropdownMenuItem
                    onClick={() => setDiscountType("PERCENT")}
                    className={`font-mono text-[10px] cursor-pointer ${
                      discountType === "PERCENT"
                        ? "bg-[rgba(0,229,160,0.15)] text-green-500"
                        : "focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                    }`}
                  >
                    <span className="mr-2">📊</span>
                    Percent (%)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setDiscountType("FIXED")}
                    className={`font-mono text-[10px] cursor-pointer ${
                      discountType === "FIXED"
                        ? "bg-[rgba(0,229,160,0.15)] text-green-500"
                        : "focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                    }`}
                  >
                    <span className="mr-2">💰</span>
                    Fixed (E£)
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        }

        if (item.discountType && item.discountValue) {
          return (
            <div className="flex items-center justify-center gap-1">
              <div className="flex flex-col items-center gap-0.5">
                <div className="flex items-center gap-1">
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-mono font-bold">
                    {item.discountType === "PERCENT"
                      ? `${item.discountValue}%`
                      : formatCurrency(item.discountValue)}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      onRemoveDiscount({ cartItemId: item.cartItemId })
                    }
                    className="h-5 w-5 p-0 text-[10px] text-red-500 hover:text-red-400 hover:bg-red-500/10"
                  >
                    ×
                  </Button>
                </div>
                <MonoText size="xs" className="text-[8px] text-amber-400">
                  −{formatCurrency(discountAmount)}
                </MonoText>
              </div>
            </div>
          );
        }

        return (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setEditingDiscountId(item.cartItemId);
              setDiscountType("PERCENT");
              setDiscountValue("");
            }}
            className="h-7 px-2 text-[9px] text-muted-foreground hover:text-green-500 hover:bg-[rgba(0,229,160,0.1)] font-mono"
          >
            + Add
          </Button>
        );
      },
    },
    {
      id: "total",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Total
          </MonoText>
        </div>
      ),
      cell: ({ row }) => {
        const item = row.original;
        const subtotal = item.price * item.unitQuantity;

        // Calculate discount
        let discountAmount = 0;
        if (item.discountType && item.discountValue) {
          if (item.discountType === "PERCENT") {
            discountAmount = (subtotal * item.discountValue) / 100;
          } else {
            discountAmount = item.discountValue;
          }
        }

        const total = subtotal - discountAmount;
        const hasDiscount = discountAmount > 0;

        return (
          <div className="flex flex-col items-end gap-0.5">
            {hasDiscount && (
              <MonoText
                size="xs"
                className="text-[9px] text-muted-foreground line-through"
              >
                {formatCurrency(subtotal)}
              </MonoText>
            )}
            <MonoText
              size="xs"
              className={`text-[11px] text-right font-bold ${
                hasDiscount ? "text-amber-400" : "text-green-500"
              }`}
            >
              {formatCurrency(total)}
            </MonoText>
          </div>
        );
      },
    },
    {
      id: "company",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Company
          </MonoText>
        </div>
      ),
      cell: ({ row }) => {
        if (!row.original.companyName) {
          return (
            <MonoText size="xs" className="text-[10px] text-muted-foreground">
              —
            </MonoText>
          );
        }

        return (
          <span title={row.original.companyName}>
            <MonoText size="xs" className="text-[10px] font-mono truncate">
              {row.original.companyName}
            </MonoText>
          </span>
        );
      },
    },
    {
      id: "location",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Location
          </MonoText>
        </div>
      ),
      cell: ({ row }) => {
        if (!row.original.locationCode) {
          return (
            <MonoText
              size="xs"
              className="text-[10px] text-center text-muted-foreground"
            >
              —
            </MonoText>
          );
        }

        return (
          <MonoText
            size="xs"
            className="text-[10px] text-center font-mono text-blue-400"
          >
            {row.original.locationCode}
          </MonoText>
        );
      },
    },
    {
      id: "notes",
      header: () => (
        <div className="text-center">
          <MonoText
            size="xs"
            color="muted"
            uppercase
            className="text-[8px] tracking-[1.5px]"
          >
            Notes
          </MonoText>
        </div>
      ),
      cell: ({ row }) => <NotesCell notes={row.original.notes} />,
    },
    {
      id: "actions",
      header: () => null,
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground hover:bg-[rgba(0,229,160,0.1)] data-[state=open]:bg-[rgba(0,229,160,0.1)] data-[state=open]:text-green-500"
            >
              <span className="text-[16px] leading-none">⋮</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-48 bg-[#0d1014] border-border"
          >
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500">
                <span className="mr-2">🎯</span>
                Set Priority
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="bg-[#0d1014] border-border">
                <DropdownMenuItem
                  onClick={() => {
                    onSetPriority({
                      cartItemId: row.original.cartItemId,
                      priority: "HIGH",
                    });
                  }}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <span className="mr-2">🔴</span>
                  High
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    onSetPriority({
                      cartItemId: row.original.cartItemId,
                      priority: "MEDIUM",
                    });
                  }}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <span className="mr-2">🟡</span>
                  Medium
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    onSetPriority({
                      cartItemId: row.original.cartItemId,
                      priority: "LOW",
                    });
                  }}
                  className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                >
                  <span className="mr-2">🟢</span>
                  Low
                </DropdownMenuItem>
                {row.original.priority && (
                  <>
                    <DropdownMenuSeparator className="bg-border" />
                    <DropdownMenuItem
                      onClick={() => {
                        onSetPriority({
                          cartItemId: row.original.cartItemId,
                          priority: null,
                        });
                      }}
                      className="font-mono text-[10px] cursor-pointer focus:bg-red-500/10 focus:text-red-500"
                    >
                      <span className="mr-2">✖️</span>
                      Clear Priority
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator className="bg-border" />
            <DropdownMenuItem
              onClick={() => {
                // TODO: Implement edit item functionality
              }}
              className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
            >
              <span className="mr-2">✏️</span>
              Edit Item
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setEditingNoteId(row.original.cartItemId);
                setNoteValue(row.original.notes || "");
                setShowNoteDialog(true);
              }}
              className="font-mono text-[10px] cursor-pointer focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
            >
              <span className="mr-2">📝</span>
              {row.original.notes ? "Edit Note" : "Add Note"}
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-border" />
            <DropdownMenuItem
              onClick={() =>
                onRemoveItem({
                  cartItemId: row.original.cartItemId,
                })
              }
              className="font-mono text-[10px] cursor-pointer focus:bg-red-500/10 focus:text-red-500"
            >
              <span className="mr-2">🗑️</span>
              Remove Item
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  // Create a stable key that changes when priorities change
  const tableKey = React.useMemo(() => {
    return items.map((item) => `${item.cartItemId}-${item.priority}`).join(",");
  }, [items]);

  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.cartItemId,
  });

  if (items.length === 0) {
    return (
      <div ref={tableContainerRef} className="space-y-3">
        {!showNewRow && (
          <Empty className="border-0">
            <EmptyHeader>
              <EmptyMedia>
                <span className="text-4xl">🛒</span>
              </EmptyMedia>
              <EmptyTitle>
                <MonoText size="xs" className="text-[11px]">
                  Cart is empty
                </MonoText>
              </EmptyTitle>
              <EmptyDescription>
                <MonoText size="xs" color="muted" className="text-[9px]">
                  Press Insert to scan items
                </MonoText>
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        {/* Show new row even when cart is empty */}
        {showNewRow && (
          <div className="p-3 bg-green-500/5 border border-green-500/30 rounded-md">
            <div className="flex items-center gap-2">
              <MonoText
                size="xs"
                color="muted"
                className="text-[9px] whitespace-nowrap"
              >
                Scan SKU:
              </MonoText>
              <Input
                ref={skuInputRef}
                type="text"
                value={skuValue}
                onChange={(e) => setSKUValue(e.target.value)}
                onKeyDown={handleSKUKeyDown}
                placeholder="Scan barcode or enter SKU/NDC..."
                className="font-mono text-[11px] h-8 bg-card border-green-500/50 focus:border-green-500 focus:ring-green-500/20 flex-1"
                autoComplete="off"
              />
              <MonoText
                size="xs"
                color="muted"
                className="text-[8px] whitespace-nowrap"
              >
                Press Enter or Esc
              </MonoText>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Ref for the wrapper div to apply styles with !important
  return (
    <div
      ref={tableContainerRef}
      className="rounded-md border border-border flex flex-col flex-1 min-h-0 min-w-0"
      key={tableKey}
    >
      <ScrollArea className="flex-1 w-full">
        <div className="min-w-max w-full">
          <table className="w-full">
            <thead className="bg-card border-b border-border sticky top-0 z-10">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    return (
                      <th
                        key={header.id}
                        className="px-3 py-2 font-normal whitespace-nowrap"
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row, index) => {
                const priority = row.original.priority;

                const borderStyle: React.CSSProperties = priority
                  ? {
                      borderLeftWidth: "4px",
                      borderLeftStyle: "solid",
                      borderLeftColor:
                        priority === "HIGH"
                          ? "#ef4444"
                          : priority === "MEDIUM"
                            ? "#eab308"
                            : "#22c55e",
                    }
                  : {};

                const bgClass =
                  index % 2 === 0 ? "bg-slate-950" : "bg-slate-900";

                return (
                  <tr
                    key={row.id}
                    style={borderStyle}
                    className={cn(
                      "border-b border-border last:border-0 hover:bg-green-500/5 transition-colors",
                      bgClass,
                    )}
                  >
                    {row.getVisibleCells().map((cell) => {
                      return (
                        <td
                          key={cell.id}
                          className="px-3 py-2.5 whitespace-nowrap"
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
              {showNewRow && (
                <tr className="bg-green-500/5 border-b border-green-500/30">
                  <td className="px-3 py-2.5" colSpan={columns.length}>
                    <div className="flex items-center gap-2">
                      <MonoText
                        size="xs"
                        color="muted"
                        className="text-[9px] whitespace-nowrap"
                      >
                        Scan SKU:
                      </MonoText>
                      <Input
                        ref={skuInputRef}
                        type="text"
                        value={skuValue}
                        onChange={(e) => setSKUValue(e.target.value)}
                        onKeyDown={handleSKUKeyDown}
                        placeholder="Scan barcode or enter SKU..."
                        className="font-mono text-[11px] h-8 bg-card border-green-500/50 focus:border-green-500 focus:ring-green-500/20 flex-1"
                        autoComplete="off"
                      />
                      <MonoText
                        size="xs"
                        color="muted"
                        className="text-[8px] whitespace-nowrap"
                      >
                        Press Enter or Esc
                      </MonoText>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <ScrollBar orientation="vertical" />
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      {/* Note Dialog */}
      <Dialog open={showNoteDialog} onOpenChange={setShowNoteDialog}>
        <DialogContent className="bg-[#0d1014] border-border">
          <DialogHeader>
            <DialogTitle className="font-mono text-green-500">
              {noteValue ? "Edit Note" : "Add Note"}
            </DialogTitle>
            <DialogDescription className="font-mono text-[10px] text-muted-foreground">
              {noteValue
                ? "Update the note for this item"
                : "Add a note to this item"}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              value={noteValue}
              onChange={(e) => setNoteValue(e.target.value)}
              placeholder="Enter note..."
              className="min-h-[100px] font-mono text-[11px] bg-transparent border-border focus:border-green-500"
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                setShowNoteDialog(false);
                setEditingNoteId(null);
                setNoteValue("");
              }}
              className="font-mono text-[10px] hover:bg-slate-700/50"
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (editingNoteId) {
                  onUpdateNote({
                    cartItemId: editingNoteId,
                    notes: noteValue.trim() || null,
                  });
                }
                setShowNoteDialog(false);
                setEditingNoteId(null);
                setNoteValue("");
              }}
              className="font-mono text-[10px] bg-green-500 hover:bg-green-600 text-black"
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
