import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MonoText } from "@/components/primitives";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useProducts,
  useUnits,
  useBatchesByProduct,
  useCategories,
  useCompanies,
} from "@meditrack/hooks";
import { useHotkey } from "@tanstack/react-hotkeys";
import { formatCurrency } from "@/lib/constants";
import { ExpiredItemAlert } from "./ExpiredItemAlert";
import { CategoryCarousel } from "./CategoryCarousel";
import type {
  ProductBatch,
  AddProductInputParams,
  ProductWithRelations,
} from "@meditrack/schema";
import { calculateProductStock } from "@meditrack/schema";

interface ProductSearchProps {
  onAddProduct: (params: AddProductInputParams) => void;
}

export function ProductSearch({ onAddProduct }: ProductSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] =
    useState<ProductWithRelations | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedUnitId, setSelectedUnitId] = useState<string>("");
  const [selectedBatch, setSelectedBatch] = useState<ProductBatch | null>(null);
  const [showExpiredAlert, setShowExpiredAlert] = useState(false);

  // Fetch products with search and category filters
  const { data: products = [], isLoading } = useProducts({
    query: searchQuery || null,
    category: selectedCategory !== "All" ? selectedCategory : null,
  });

  // Fetch all units
  const { data: units = [] } = useUnits();

  // Fetch categories
  const { data: categoriesData = [] } = useCategories();

  // Fetch companies
  const { data: companies = [] } = useCompanies();

  // Fetch batches for selected product
  const { data: batches = [] } = useBatchesByProduct(selectedProduct?.id || "");

  // Hotkey to open product search (F1)
  useHotkey(
    "F1",
    () => {
      setIsOpen(true);
    },
    {
      enabled: !isOpen,
      preventDefault: true,
    },
  );

  // Auto-select first batch when batches are loaded
  useEffect(() => {
    if (batches.length > 0 && !selectedBatch) {
      setSelectedBatch(batches[0]); // FEFO - First batch is earliest expiry
    }
  }, [batches, selectedBatch]);

  const handleSelectProduct = (product: ProductWithRelations) => {
    setSelectedProduct(product);
    setQuantity(1);
    setSelectedBatch(null); // Reset batch selection

    // Find default unit or fallback to base unit
    if (product.unitConfig) {
      const defaultConversion = product.unitConfig.conversions.find(
        (c) => c.isDefault && c.isEnabled,
      );

      if (defaultConversion) {
        setSelectedUnitId(defaultConversion.fromUnitId);
      } else {
        // Fallback to first enabled unit
        const firstEnabled = product.unitConfig.conversions.find(
          (c) => c.isEnabled,
        );
        setSelectedUnitId(
          firstEnabled?.fromUnitId || product.unitConfig.baseUnitId,
        );
      }
    }
  };

  // Auto-select first batch when batches are loaded
  useEffect(() => {
    if (batches.length > 0 && !selectedBatch) {
      setSelectedBatch(batches[0]); // FEFO - First batch is earliest expiry
    }
  }, [batches, selectedBatch]);

  const handleAddToCart = () => {
    if (selectedProduct && selectedUnitId && selectedBatch) {
      // Check if batch is expired
      const expiryDate = new Date(selectedBatch.expiryDate);
      const now = new Date();
      const isExpired = expiryDate < now;

      if (isExpired) {
        // Show expired alert instead of adding to cart
        setShowExpiredAlert(true);
        return;
      }

      // Calculate total quantity in base units
      const conversion = selectedProduct.unitConfig?.conversions.find(
        (c) => c.fromUnitId === selectedUnitId,
      );
      const baseQuantity = conversion ? quantity * conversion.factor : quantity;
      const conversionFactor = conversion?.factor || 1;

      // Convert purchase price to match selected unit
      const unitPurchasePrice = selectedBatch.purchasePrice
        ? selectedBatch.purchasePrice * conversionFactor
        : null;

      onAddProduct({
        product: selectedProduct,
        baseQuantity,
        unitId: selectedUnitId,
        unitQuantity: quantity,
        baseStock: calculateProductStock(selectedProduct.branchInventory),
        locationCode: null, // Will be resolved by parent component
        companyName: null, // Will be resolved by parent component
        notes: selectedProduct.notes,
        batchId: selectedBatch.id,
        batchNumber: selectedBatch.batchNumber,
        expiryDate: selectedBatch.expiryDate.toISOString(),
        purchasePrice: unitPurchasePrice,
        basePurchasePrice: selectedBatch.purchasePrice,
        discountType: null,
        discountValue: null,
        priority: null,
      });
      setIsOpen(false);
      setSelectedProduct(null);
      setSearchQuery("");
      setQuantity(1);
      setSelectedUnitId("");
      setSelectedBatch(null);
    }
  };

  // Get available units for selected product (only enabled units)
  const getAvailableUnits = () => {
    if (!selectedProduct?.unitConfig) return [];

    const availableUnits: Array<{
      unit: (typeof units)[0];
      conversion: (typeof selectedProduct.unitConfig.conversions)[0] | null;
    }> = [];

    // Add units from conversions (only enabled ones)
    selectedProduct.unitConfig.conversions.forEach((conversion) => {
      if (conversion.isEnabled) {
        const unit = units.find((u) => u.id === conversion.fromUnitId);
        if (unit) {
          availableUnits.push({ unit, conversion });
        }
      }
    });

    return availableUnits;
  };

  // Calculate price for selected unit
  const getUnitPrice = () => {
    if (!selectedProduct || !selectedUnitId) return 0;

    const conversion = selectedProduct.unitConfig?.conversions.find(
      (c) => c.fromUnitId === selectedUnitId,
    );

    if (conversion) {
      return selectedProduct.price * conversion.factor;
    }

    return selectedProduct.price;
  };

  // Calculate stock in selected unit
  const getStockInUnit = () => {
    if (!selectedProduct || !selectedUnitId) return 0;

    const totalStock = calculateProductStock(selectedProduct.branchInventory);
    const conversion = selectedProduct.unitConfig?.conversions.find(
      (c) => c.fromUnitId === selectedUnitId,
    );

    if (conversion) {
      return Math.floor(totalStock / conversion.factor);
    }

    return totalStock;
  };

  const getStockStatus = (stock: number) => {
    if (stock > 100) return { color: "text-green-500", label: "In Stock" };
    if (stock > 50) return { color: "text-orange-500", label: "Low Stock" };
    return { color: "text-red-500", label: "Very Low" };
  };

  // Get unit name for alert
  const getUnitName = () => {
    if (!selectedUnitId) return "";
    const unit = units.find((u) => u.id === selectedUnitId);
    return unit?.name || "";
  };

  return (
    <>
      {/* Expired Item Alert */}
      {selectedProduct && selectedBatch && (
        <ExpiredItemAlert
          isOpen={showExpiredAlert}
          onClose={() => setShowExpiredAlert(false)}
          productName={selectedProduct.name}
          batchNumber={selectedBatch.batchNumber}
          expiryDate={selectedBatch.expiryDate.toISOString()}
          quantity={quantity}
          unitName={getUnitName()}
          purchasePrice={selectedBatch.purchasePrice}
        />
      )}

      {/* Search Input Trigger */}
      <div className="flex gap-1.5">
        <div className="relative flex-1">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setIsOpen(true)}
            className="flex-1 bg-[#0d1014] border-border font-mono text-[11px] focus-visible:ring-green-500 h-9 pr-16"
            placeholder="Scan barcode or search by name or SKU..."
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 text-[9px] font-mono bg-muted rounded border border-border">
              ⌘K
            </kbd>
          </div>
        </div>
        <Button
          size="sm"
          onClick={() => setIsOpen(true)}
          className="font-mono text-[10px] tracking-[0.5px] uppercase bg-green-600 text-black hover:bg-[#00ffb3] h-9 px-4"
        >
          Search
        </Button>
      </div>

      {/* Product Search Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-4xl! bg-[#0d1014] border-border p-0 gap-0 h-[85vh] flex flex-col">
          <div className="flex flex-1 min-h-0">
            {/* Left Panel - Search & Results */}
            <div className="flex-1 flex flex-col min-w-0">
              {/* Search Header */}
              <DialogHeader className="p-4 border-b border-border space-y-0">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-lg">🔍</span>
                  <DialogTitle className="font-mono text-[10px] tracking-[2px] uppercase text-muted-foreground font-normal">
                    Product Search
                  </DialogTitle>
                  <div className="flex-1" />
                  <MonoText size="xs" color="muted" className="text-[9px]">
                    {isLoading ? "Loading..." : `${products.length} products`}
                  </MonoText>
                </div>
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, barcode, or manufacturer..."
                  className="bg-card border-border font-mono text-[11px] focus-visible:ring-green-500 mb-3"
                  autoFocus
                />
                {/* Category Filter */}
                <CategoryCarousel
                  categories={categoriesData}
                  selectedCategory={selectedCategory}
                  onSelectCategory={setSelectedCategory}
                />
              </DialogHeader>

              {/* Product List */}
              <ScrollArea className="flex-1 min-h-0 p-2">
                {isLoading ? (
                  <div className="text-center py-12">
                    <div className="w-10 h-10 border-3 border-[rgba(0,229,160,0.1)] border-t-[#00e5a0] rounded-full animate-spin mx-auto mb-2" />
                    <MonoText size="xs" color="muted" className="text-[10px]">
                      Loading products...
                    </MonoText>
                  </div>
                ) : products.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-4xl mb-2">📦</div>
                    <MonoText size="xs" color="muted" className="text-[10px]">
                      No products found
                    </MonoText>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {products.map((product) => {
                      const productStock = calculateProductStock(
                        product.branchInventory,
                      );
                      const stockStatus = getStockStatus(productStock);
                      const isSelected = selectedProduct?.id === product.id;

                      return (
                        <button
                          key={product.id}
                          onClick={() => handleSelectProduct(product)}
                          className={`w-full p-2.5 rounded border transition-all text-left ${
                            isSelected
                              ? "bg-[rgba(0,229,160,0.1)] border-green-500"
                              : "bg-card hover:bg-[rgba(0,229,160,0.05)] border-transparent hover:border-green-500/50"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <div className="font-medium text-[11px] truncate">
                                  {product.name}
                                </div>
                                <span
                                  className={`text-[8px] px-1.5 py-0.5 rounded ${stockStatus.color} bg-current/10`}
                                >
                                  {stockStatus.label}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 mb-1">
                                <MonoText
                                  size="xs"
                                  color="muted"
                                  className="text-[9px]"
                                >
                                  {companies.find(
                                    (c) => c.id === product.companyId,
                                  )?.name || "—"}
                                </MonoText>
                              </div>
                              <div className="flex items-center gap-2">
                                <MonoText
                                  size="xs"
                                  color="muted"
                                  className="text-[9px]"
                                >
                                  📦 Stock: {productStock}
                                </MonoText>
                                <span className="text-muted-foreground text-[9px]">
                                  •
                                </span>
                                <MonoText
                                  size="xs"
                                  color="muted"
                                  className="text-[9px]"
                                >
                                  🏷️ {product.category.name}
                                </MonoText>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-green-500 font-bold text-[13px]">
                                {formatCurrency(product.price)}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
            </div>

            {/* Right Panel - Selected Product Details */}
            {selectedProduct && (
              <div className="w-80 border-l border-border p-4 flex flex-col overflow-y-auto">
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-lg">📦</span>
                  <MonoText
                    size="xs"
                    uppercase
                    className="text-[10px] tracking-[2px]"
                  >
                    Product Details
                  </MonoText>
                </div>

                <Card className="bg-card border-border p-3 mb-4">
                  <div className="mb-3">
                    <div className="font-medium text-[12px] mb-2">
                      {selectedProduct.name}
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[9px]">
                        <MonoText size="xs" color="muted">
                          Barcode
                        </MonoText>
                        <MonoText size="xs">{selectedProduct.barcode}</MonoText>
                      </div>
                      <div className="flex justify-between text-[9px]">
                        <MonoText size="xs" color="muted">
                          Manufacturer
                        </MonoText>
                        <MonoText size="xs">
                          {companies.find(
                            (c) => c.id === selectedProduct.companyId,
                          )?.name || "—"}
                        </MonoText>
                      </div>
                      <div className="flex justify-between text-[9px]">
                        <MonoText size="xs" color="muted">
                          Category
                        </MonoText>
                        <MonoText size="xs">
                          {selectedProduct.category.name}
                        </MonoText>
                      </div>
                      <div className="flex justify-between text-[9px]">
                        <MonoText size="xs" color="muted">
                          Stock (
                          {selectedUnitId
                            ? units.find((u) => u.id === selectedUnitId)
                                ?.abbreviation
                            : "base"}
                          )
                        </MonoText>
                        <MonoText
                          size="xs"
                          className={getStockStatus(getStockInUnit()).color}
                        >
                          {getStockInUnit()} units
                        </MonoText>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border">
                    <div className="flex justify-between items-center">
                      <MonoText
                        size="xs"
                        color="muted"
                        uppercase
                        className="text-[9px]"
                      >
                        Unit Price
                      </MonoText>
                      <div className="text-green-500 font-bold text-[16px]">
                        {formatCurrency(getUnitPrice())}
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Batch Selector */}
                {batches.length > 0 && (
                  <div className="mb-4">
                    <MonoText
                      size="xs"
                      color="muted"
                      uppercase
                      className="text-[9px] mb-2"
                    >
                      Batch/Lot
                    </MonoText>
                    <Select
                      value={selectedBatch?.id || ""}
                      onValueChange={(batchId: string) => {
                        const batch = batches.find(
                          (b: ProductBatch) => b.id === batchId,
                        );
                        setSelectedBatch(batch || null);
                      }}
                    >
                      <SelectTrigger className="h-9 font-mono text-[11px] bg-card border-border">
                        <SelectValue placeholder="Select batch" />
                      </SelectTrigger>
                      <SelectContent>
                        {batches.map((batch: ProductBatch) => {
                          const expiryDate = new Date(batch.expiryDate);
                          const now = new Date();
                          const daysUntilExpiry = Math.floor(
                            (expiryDate.getTime() - now.getTime()) /
                              (1000 * 60 * 60 * 24),
                          );
                          const isExpired = expiryDate < now;
                          const isExpiringSoon =
                            !isExpired && daysUntilExpiry <= 90;

                          return (
                            <SelectItem
                              key={batch.id}
                              value={batch.id}
                              className="font-mono text-[10px]"
                            >
                              <div className="flex flex-col gap-0.5">
                                <div className="flex items-center gap-2">
                                  <span>{batch.batchNumber}</span>
                                  {isExpired && (
                                    <span className="text-red-500 text-[8px] font-bold">
                                      ❌ EXPIRED
                                    </span>
                                  )}
                                  {isExpiringSoon && (
                                    <span className="text-orange-500 text-[8px]">
                                      ⚠️ {daysUntilExpiry}d
                                    </span>
                                  )}
                                </div>
                                <div
                                  className={`text-[9px] ${isExpired ? "text-red-500" : "text-muted-foreground"}`}
                                >
                                  Exp: {expiryDate.toLocaleDateString()} · Qty:{" "}
                                  {batch.quantity} · Cost:{" "}
                                  {formatCurrency(batch.purchasePrice)}
                                </div>
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Unit Selector */}
                {getAvailableUnits().length > 0 && (
                  <div className="mb-4">
                    <MonoText
                      size="xs"
                      color="muted"
                      uppercase
                      className="text-[9px] mb-2"
                    >
                      Selling Unit
                    </MonoText>
                    <Select
                      value={selectedUnitId}
                      onValueChange={setSelectedUnitId}
                    >
                      <SelectTrigger className="h-9 font-mono text-[11px] bg-card border-border">
                        <SelectValue placeholder="Select unit" />
                      </SelectTrigger>
                      <SelectContent>
                        {getAvailableUnits().map(({ unit, conversion }) => {
                          const factor = conversion?.factor || 1;
                          const price = selectedProduct.price * factor;
                          const isDefault = conversion?.isDefault || false;

                          return (
                            <SelectItem
                              key={unit.id}
                              value={unit.id}
                              className="font-mono text-[10px]"
                            >
                              <div className="flex items-center justify-between gap-4">
                                <span>
                                  {unit.name} ({unit.abbreviation})
                                  {isDefault && (
                                    <span className="ml-1.5 text-green-500 text-[8px]">
                                      ✓ DEFAULT
                                    </span>
                                  )}
                                </span>
                                {factor > 1 && (
                                  <span className="text-muted-foreground text-[9px]">
                                    {factor}x · {formatCurrency(price)}
                                  </span>
                                )}
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Quantity Selector */}
                <div className="mb-4">
                  <MonoText
                    size="xs"
                    color="muted"
                    uppercase
                    className="text-[9px] mb-2"
                  >
                    Quantity
                  </MonoText>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="h-9 w-9 p-0"
                    >
                      −
                    </Button>
                    <div className="flex-1 h-9 flex items-center justify-center bg-background border border-input rounded-md">
                      <MonoText
                        size="xs"
                        className="text-[13px] font-bold text-foreground"
                      >
                        {quantity}
                      </MonoText>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setQuantity(Math.min(getStockInUnit(), quantity + 1))
                      }
                      className="h-9 w-9 p-0"
                    >
                      +
                    </Button>
                  </div>
                </div>

                {/* Total */}
                <Card className="bg-card border-border p-3 mb-4">
                  <div className="flex justify-between items-center">
                    <MonoText
                      size="xs"
                      color="muted"
                      uppercase
                      className="text-[9px]"
                    >
                      Total
                    </MonoText>
                    <div className="text-green-500 font-bold text-[18px]">
                      {formatCurrency(getUnitPrice() * quantity)}
                    </div>
                  </div>
                  {selectedUnitId &&
                    selectedUnitId !==
                      selectedProduct.unitConfig?.baseUnitId && (
                      <div className="mt-2 pt-2 border-t border-border">
                        <MonoText
                          size="xs"
                          color="muted"
                          className="text-[9px]"
                        >
                          ={" "}
                          {quantity *
                            (selectedProduct.unitConfig?.conversions.find(
                              (c) => c.fromUnitId === selectedUnitId,
                            )?.factor || 1)}{" "}
                          {
                            units.find(
                              (u) =>
                                u.id === selectedProduct.unitConfig?.baseUnitId,
                            )?.abbreviation
                          }{" "}
                          (base units)
                        </MonoText>
                      </div>
                    )}
                </Card>

                <div className="flex-1" />

                {/* Actions */}
                <div className="space-y-2">
                  <Button
                    onClick={handleAddToCart}
                    disabled={!selectedBatch}
                    className="w-full font-mono text-[11px] tracking-[0.5px] uppercase bg-green-600 text-black hover:bg-[#00ffb3] h-10 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Add to Cart
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsOpen(false);
                      setSelectedProduct(null);
                    }}
                    className="w-full font-mono text-[10px] tracking-[0.5px] uppercase h-8"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
