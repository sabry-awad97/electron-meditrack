import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { MonoText } from "@/components/primitives";
import {
  Page,
  AppSidebar,
  MainNavigation,
  ToolsNavigation,
  PageHeader,
  PageHeaderAction,
  StatsPanel,
  ActivityLog,
  StatusBar,
} from "@/components/layout";
import { ProfileDropdown } from "@/components/layout/ProfileDropdown";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import {
  CartTable,
  CustomerSelector,
  ProductSearch,
  HeldTransactionsDialog,
  ReceiptPreviewDialog,
  POSDock,
} from "./-components";
import { createFileRoute } from "@tanstack/react-router";
import { useHotkey, formatForDisplay } from "@tanstack/react-hotkeys";
import {
  useUnits,
  useLocations,
  useCompanies,
  useHoldTransaction,
} from "@meditrack/hooks";
import { usePOSStore } from "@/stores/usePOSStore";
import { formatCurrency } from "@/lib/constants";
import type { ProductWithRelations, HeldTransaction } from "@meditrack/schema";
import React from "react";

export const Route = createFileRoute("/_app/pos/")({
  component: POSComponent,
});

function POSComponent() {
  // Zustand store
  const cartItems = usePOSStore((state) => state.cartItems);
  const selectedCustomer = usePOSStore((state) => state.selectedCustomer);
  const taxRate = usePOSStore((state) => state.taxRate);
  const additionalDiscountType = usePOSStore(
    (state) => state.additionalDiscountType,
  );
  const additionalDiscountValue = usePOSStore(
    (state) => state.additionalDiscountValue,
  );
  const payments = usePOSStore((state) => state.payments);
  const addProduct = usePOSStore((state) => state.addProduct);
  const updateQuantity = usePOSStore((state) => state.updateQuantity);
  const changeUnit = usePOSStore((state) => state.changeUnit);
  const changeBatch = usePOSStore((state) => state.changeBatch);
  const removeItem = usePOSStore((state) => state.removeItem);
  const applyDiscount = usePOSStore((state) => state.applyDiscount);
  const removeDiscount = usePOSStore((state) => state.removeDiscount);
  const setPriority = usePOSStore((state) => state.setPriority);
  const clearCart = usePOSStore((state) => state.clearCart);
  const setCustomer = usePOSStore((state) => state.setCustomer);
  const setTaxRate = usePOSStore((state) => state.setTaxRate);
  const setAdditionalDiscount = usePOSStore(
    (state) => state.setAdditionalDiscount,
  );
  const addPayment = usePOSStore((state) => state.addPayment);
  const removePayment = usePOSStore((state) => state.removePayment);
  const clearPayments = usePOSStore((state) => state.clearPayments);
  const loadHeldTransaction = usePOSStore((state) => state.loadHeldTransaction);
  const resetStore = usePOSStore((state) => state.resetStore);

  // Fetch units for display
  const { data: units = [] } = useUnits();
  const { data: locations = [] } = useLocations();
  const { data: companies = [] } = useCompanies();
  const holdTransaction = useHoldTransaction();

  // Local state for editing
  const [editingTax, setEditingTax] = React.useState(false);
  const [taxInput, setTaxInput] = React.useState("");
  const [editingAdditionalDiscount, setEditingAdditionalDiscount] =
    React.useState(false);
  const [additionalDiscountTypeInput, setAdditionalDiscountTypeInput] =
    React.useState<"PERCENT" | "FIXED">("PERCENT");
  const [additionalDiscountInput, setAdditionalDiscountInput] =
    React.useState("");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = React.useState<
    "CASH" | "CARD" | "INSURANCE" | "DIGITAL" | null
  >(null);
  const [paymentAmount, setPaymentAmount] = React.useState("");
  const [showHeldTransactions, setShowHeldTransactions] = React.useState(false);
  const [showReceiptPreview, setShowReceiptPreview] = React.useState(false);
  const productSearchRef = React.useRef<HTMLInputElement>(null);

  // Hotkeys for POS actions
  useHotkey("Mod+Enter", () => {
    if (cartItems.length > 0) {
      console.log("Complete transaction");
    }
  });

  useHotkey("Mod+Shift+X", () => {
    clearCart();
    clearPayments();
  });

  useHotkey("Mod+P", () => {
    if (cartItems.length > 0) {
      setShowReceiptPreview(true);
    }
  });

  const handleAddProduct = (params: {
    product: ProductWithRelations;
    baseQuantity: number;
    unitId: string;
    unitQuantity: number;
    baseStock: number;
    batchId?: string | null;
    batchNumber?: string | null;
    expiryDate?: string | null;
    purchasePrice?: number | null;
    basePurchasePrice?: number | null;
    discountType?: "PERCENT" | "FIXED" | null;
    discountValue?: number | null;
    priority?: "HIGH" | "MEDIUM" | "LOW" | null;
  }) => {
    const {
      product,
      baseQuantity,
      unitId,
      unitQuantity,
      baseStock,
      batchId = null,
      batchNumber = null,
      expiryDate = null,
      purchasePrice = null,
      basePurchasePrice = null,
      discountType = null,
      discountValue = null,
      priority = null,
    } = params;

    const unit = units.find((u) => u.id === unitId);
    if (!unit) return;

    const conversion = product.unitConfig?.conversions.find(
      (c) => c.fromUnitId === unitId,
    );
    const conversionFactor = conversion?.factor || 1;
    const unitPrice = product.price * conversionFactor;

    // If basePurchasePrice is provided, use it; otherwise use purchasePrice as base
    const finalBasePurchasePrice = basePurchasePrice || purchasePrice;

    // Convert purchase price to match the selected unit
    // Purchase price from batch is per base unit, multiply by conversion factor
    const unitPurchasePrice = finalBasePurchasePrice
      ? finalBasePurchasePrice * conversionFactor
      : null;

    // Resolve location code from locationId
    const location = product.locationId
      ? locations.find((loc) => loc.id === product.locationId)
      : null;
    const locationCode = location?.code || null;

    // Resolve company name from companyId
    const company = product.companyId
      ? companies.find((comp) => comp.id === product.companyId)
      : null;
    const companyName = company?.name || null;

    addProduct({
      product,
      baseQuantity,
      unitId,
      unitQuantity,
      unitName: unit.name,
      unitPrice,
      baseStock,
      locationCode,
      companyName,
      notes: product.notes,
      batchId,
      batchNumber,
      expiryDate,
      purchasePrice: unitPurchasePrice,
      basePurchasePrice: finalBasePurchasePrice,
      discountType,
      discountValue,
      priority,
    });
  };

  const subtotalBeforeDiscount = cartItems.reduce(
    (sum, item) => sum + item.price * item.unitQuantity,
    0,
  );

  const totalDiscount = cartItems.reduce((sum, item) => {
    if (!item.discountType || !item.discountValue) return sum;

    const itemSubtotal = item.price * item.unitQuantity;
    if (item.discountType === "PERCENT") {
      return sum + (itemSubtotal * item.discountValue) / 100;
    } else {
      return sum + item.discountValue;
    }
  }, 0);

  const subtotalAfterItemDiscounts = subtotalBeforeDiscount - totalDiscount;

  // Calculate additional discount
  let additionalDiscountAmount = 0;
  if (additionalDiscountType && additionalDiscountValue) {
    if (additionalDiscountType === "PERCENT") {
      additionalDiscountAmount =
        (subtotalAfterItemDiscounts * additionalDiscountValue) / 100;
    } else {
      additionalDiscountAmount = additionalDiscountValue;
    }
  }

  const subtotal = subtotalAfterItemDiscounts - additionalDiscountAmount;
  const tax = subtotal * (taxRate / 100);
  const total = subtotal + tax;

  // Calculate payment totals
  const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const remainingBalance = total - totalPaid;
  const changeDue = totalPaid > total ? totalPaid - total : 0;

  // Payment method handlers
  const handlePaymentMethodClick = (
    method: "CASH" | "CARD" | "INSURANCE" | "DIGITAL",
  ) => {
    setSelectedPaymentMethod(method);
    // Auto-fill remaining balance for quick payment
    setPaymentAmount(remainingBalance > 0 ? remainingBalance.toFixed(2) : "");
  };

  const handleAddPayment = () => {
    if (!selectedPaymentMethod || !paymentAmount) return;

    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) return;

    addPayment({
      method: selectedPaymentMethod,
      amount,
      reference: null,
    });

    // Reset payment input
    setSelectedPaymentMethod(null);
    setPaymentAmount("");
  };

  const handleQuickPayment = (
    method: "CASH" | "CARD" | "INSURANCE" | "DIGITAL",
  ) => {
    if (remainingBalance <= 0) return;

    addPayment({
      method,
      amount: remainingBalance,
      reference: null,
    });
  };

  const handleHoldTransaction = async () => {
    if (cartItems.length === 0) {
      alert("Cannot hold an empty cart");
      return;
    }

    try {
      await holdTransaction.mutateAsync({
        branchId: "branch-1", // TODO: Get from context/store
        cashierId: "current-user", // TODO: Get from auth context
        registerId: "REG-1", // TODO: Get from system/config
        taxRate,
        subtotal,
        total,
        itemCount: cartItems.length,
        cartItems: cartItems.map((item) => ({
          productId: item.id,
          unitId: item.unitId,
          batchId: item.batchId || null,
          quantity: item.quantity,
          unitQuantity: item.unitQuantity,
          unitPrice: item.price,
          purchasePrice: item.purchasePrice || null,
          basePurchasePrice: item.basePurchasePrice || null,
          discountType: item.discountType || null,
          discountValue: item.discountValue || null,
          priority: item.priority || null,
          notes: item.notes || null,
          // Denormalized fields for cart restoration
          name: item.name,
          sku: item.sku,
          price: item.price,
          unitName: item.unitName,
          baseStock: item.baseStock,
          locationCode: item.locationCode || null,
          companyName: item.companyName || null,
          batchNumber: item.batchNumber || null,
          expiryDate: item.expiryDate || null,
        })),
        customerId: selectedCustomer?.id || null,
        additionalDiscountType: additionalDiscountType || null,
        additionalDiscountValue: additionalDiscountValue || null,
        payments,
      });

      // Clear cart after successful hold
      resetStore();
      alert("Transaction held successfully");
    } catch (error) {
      console.error("Error holding transaction:", error);
      alert("Failed to hold transaction");
    }
  };

  const handleResumeTransaction = (transaction: HeldTransaction) => {
    // Map orderLineItems to CartItems format (id -> cartItemId)
    const cartItems = transaction.orderLineItems.map((item) => ({
      ...item,
      cartItemId: item.id, // Map database id to cartItemId
    }));

    // Load the held transaction into the store
    loadHeldTransaction({
      cartItems,
      selectedCustomer:
        transaction.customerId && transaction.customer
          ? {
              id: transaction.customerId,
              name: transaction.customer.name || "",
              email: transaction.customer.email || "",
              phoneNumbers: transaction.customer.phoneNumbers || null,
              dateOfBirth: transaction.customer.dateOfBirth || null,
              address: transaction.customer.address || null,
              city: transaction.customer.city || null,
              state: transaction.customer.state || null,
              postalCode: transaction.customer.postalCode || null,
              notes: transaction.customer.notes || null,
              lastVisit: null,
              totalPurchases: 0,
              loyaltyPoints: 0,
              isActive: true,
              createdAt: new Date(),
              updatedAt: new Date(),
            }
          : null,
      taxRate: transaction.taxRate,
      additionalDiscountType: transaction.additionalDiscountType,
      additionalDiscountValue: transaction.additionalDiscountValue,
      payments: transaction.payments || [],
    });
  };

  const frequentItems = [
    { name: "Acetaminophen 500mg", price: 6.99, stock: 245 },
    { name: "Aspirin 81mg", price: 4.49, stock: 189 },
    { name: "Vitamin D3 1000IU", price: 9.99, stock: 156 },
    { name: "Omeprazole 20mg", price: 14.99, stock: 98 },
    { name: "Cetirizine 10mg", price: 11.49, stock: 134 },
  ];

  return (
    <Page
      title="PharmaCare — Point of Sale"
      subtitle="Register #1 · Active Session"
      statusBar={
        <StatusBar>
          <StatusBar.Left>
            <StatusBar.Item icon="💳" label="POS" />
            <StatusBar.Item
              icon="📊"
              label="Sales Today"
              value={47}
              color="green"
            />
            <StatusBar.Item
              icon="💰"
              label="Revenue"
              value="E£2.8K"
              color="green"
            />
          </StatusBar.Left>
          <StatusBar.Right>
            <StatusBar.Item icon="🖨️" label="Printer" color="green" />
            <StatusBar.Item icon="📡" label="Network" color="green" />
            <StatusBar.Item icon="🔋" label="Register #1" />
          </StatusBar.Right>
        </StatusBar>
      }
    >
      <Page.Left>
        <AppSidebar
          sections={[
            { title: "Modules", items: <MainNavigation /> },
            { title: "Tools", items: <ToolsNavigation /> },
            {
              title: "Quick Access",
              items: (
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { icon: "💊", label: "Rx" },
                    { icon: "🏥", label: "OTC" },
                    { icon: "🩹", label: "Supplies" },
                    { icon: "💉", label: "Vaccines" },
                  ].map((item, i) => (
                    <Button
                      key={i}
                      variant="outline"
                      className="h-14 flex flex-col items-center justify-center gap-0.5 bg-card border-border hover:border-green-500 hover:bg-[rgba(0,229,160,0.05)]"
                    >
                      <span className="text-lg">{item.icon}</span>
                      <MonoText size="xs" uppercase className="text-[8px]">
                        {item.label}
                      </MonoText>
                    </Button>
                  ))}
                </div>
              ),
            },
            {
              title: "Frequent Items",
              items: (
                <>
                  {frequentItems.map((item, i) => (
                    <Button
                      key={i}
                      variant="ghost"
                      className="w-full justify-start h-auto py-1.5 px-2 font-mono text-[10px] text-muted-foreground hover:text-foreground hover:bg-[rgba(0,229,160,0.05)]"
                    >
                      <div className="flex flex-col items-start gap-0.5 flex-1">
                        <span className="text-foreground text-[10px]">
                          {item.name}
                        </span>
                        <div className="flex items-center gap-1.5 text-[9px]">
                          <span className="text-green-500">
                            {formatCurrency(item.price)}
                          </span>
                          <span>·</span>
                          <span>Stock: {item.stock}</span>
                        </div>
                      </div>
                    </Button>
                  ))}
                </>
              ),
            },
          ]}
          footer={<ProfileDropdown />}
        />
      </Page.Left>

      <Page.Content>
        <div className="flex flex-col h-full min-w-0">
          <PageHeader
            title="New Transaction"
            actions={
              <>
                {/* Quick Actions Shortcuts - Grid Layout */}
                <div className="grid grid-cols-3 gap-x-3 gap-y-1 mr-3 px-3 py-1.5 bg-card/30 rounded-md">
                  {/* Row 1: Shortcuts */}
                  <kbd className="px-1.5 py-0.5 text-[8px] font-mono bg-green-500/10 text-green-500 border border-green-500/30 rounded shadow-sm text-center">
                    {formatForDisplay("Insert")}
                  </kbd>
                  <kbd className="px-1.5 py-0.5 text-[8px] font-mono bg-muted/30 border border-border rounded text-center">
                    {formatForDisplay("F1")}
                  </kbd>
                  <kbd className="px-1.5 py-0.5 text-[8px] font-mono bg-muted/30 border border-border rounded text-center">
                    {formatForDisplay("Mod+Shift+C")}
                  </kbd>
                  {/* Row 2: Labels */}
                  <MonoText
                    size="xs"
                    color="muted"
                    className="text-[8px] text-center"
                  >
                    Scan
                  </MonoText>
                  <MonoText
                    size="xs"
                    color="muted"
                    className="text-[8px] text-center"
                  >
                    Search
                  </MonoText>
                  <MonoText
                    size="xs"
                    color="muted"
                    className="text-[8px] text-center"
                  >
                    Customer
                  </MonoText>
                </div>
                <PageHeaderAction
                  variant="outline"
                  onClick={() => setShowHeldTransactions(true)}
                >
                  View Holds
                </PageHeaderAction>
                <PermissionGuard permission="sale:hold">
                  <PageHeaderAction
                    variant="outline"
                    onClick={handleHoldTransaction}
                  >
                    {cartItems.length === 0 ? "Hold (Empty)" : "Hold"}
                  </PageHeaderAction>
                </PermissionGuard>
                <PermissionGuard permission="sale:void">
                  <PageHeaderAction variant="outline">
                    <span className="text-red-500">Void</span>
                  </PageHeaderAction>
                </PermissionGuard>
              </>
            }
          />

          {/* Held Transactions Dialog */}
          <HeldTransactionsDialog
            isOpen={showHeldTransactions}
            onClose={() => setShowHeldTransactions(false)}
            onResumeTransaction={handleResumeTransaction}
          />

          {/* Receipt Preview Dialog */}
          <ReceiptPreviewDialog
            isOpen={showReceiptPreview}
            onClose={() => setShowReceiptPreview(false)}
          />

          {/* Customer Selector */}
          <div className="mb-4 shrink-0">
            <CustomerSelector
              selectedCustomer={selectedCustomer}
              onSelectCustomer={setCustomer}
            />
          </div>

          {/* Product Search */}
          <div className="mb-4 shrink-0">
            <ProductSearch onAddProduct={handleAddProduct} />
          </div>

          <Card className="bg-[#0d1014] border-border mb-3 flex-1 flex flex-col min-h-0 min-w-0">
            <CardHeader className="pb-2 pt-3 px-3 shrink-0">
              <div className="flex justify-between items-center">
                <CardTitle className="font-mono text-[8px] tracking-[2.5px] uppercase text-muted-foreground font-normal">
                  Cart Items ({cartItems.length})
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    clearCart();
                    clearPayments();
                  }}
                  disabled={cartItems.length === 0}
                  className="font-mono text-[9px] tracking-[0.5px] uppercase h-6 text-red-500 hover:text-red-400 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Clear All
                </Button>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-3 flex-1 min-h-0 flex flex-col">
              <CartTable
                items={cartItems}
                onUpdateQuantity={updateQuantity}
                onChangeUnit={changeUnit}
                onChangeBatch={changeBatch}
                onRemoveItem={removeItem}
                onAddProduct={handleAddProduct}
                onApplyDiscount={applyDiscount}
                onRemoveDiscount={removeDiscount}
                onSetPriority={setPriority}
                onUpdateNote={() => {}}
              />
            </CardContent>
          </Card>

          <div className="shrink-0">
            <ActivityLog
              entries={[
                {
                  time: "15:42:18",
                  type: "success",
                  message: "Item added — Amoxicillin 500mg",
                },
                {
                  time: "15:42:22",
                  type: "success",
                  message: "Item added — Ibuprofen 200mg (x2)",
                },
                {
                  time: "15:42:25",
                  type: "info",
                  message: `Awaiting payment — Total: ${formatCurrency(total)}`,
                },
              ]}
            />
          </div>
        </div>
      </Page.Content>

      <Page.Right padding={false}>
        <div className="p-6 flex flex-col h-full">
          <div className="font-mono text-[8px] tracking-[2.5px] uppercase text-muted-foreground mb-3">
            Transaction Summary
          </div>

          <Card className="bg-card border-border mb-3">
            <CardContent className="p-3 space-y-2">
              <div className="flex justify-between items-center">
                <MonoText
                  size="xs"
                  color="muted"
                  uppercase
                  className="text-[9px]"
                >
                  Subtotal
                </MonoText>
                <MonoText size="xs" className="text-[11px]">
                  {formatCurrency(subtotalBeforeDiscount)}
                </MonoText>
              </div>
              {totalDiscount > 0 && (
                <div className="flex justify-between items-center">
                  <MonoText
                    size="xs"
                    color="muted"
                    uppercase
                    className="text-[9px]"
                  >
                    Item Discounts
                  </MonoText>
                  <MonoText size="xs" className="text-[11px] text-amber-400">
                    −{formatCurrency(totalDiscount)}
                  </MonoText>
                </div>
              )}

              {/* Additional Discount */}
              <div className="flex justify-between items-center">
                {editingAdditionalDiscount ? (
                  <>
                    <MonoText
                      size="xs"
                      color="muted"
                      uppercase
                      className="text-[9px]"
                    >
                      Add. Discount
                    </MonoText>
                    <div className="flex items-center gap-1">
                      <Input
                        type="text"
                        inputMode="decimal"
                        value={additionalDiscountInput}
                        onChange={(e) =>
                          setAdditionalDiscountInput(e.target.value)
                        }
                        placeholder="0"
                        className="h-7 w-16 text-[10px] font-mono text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            const value = parseFloat(additionalDiscountInput);
                            if (!isNaN(value) && value > 0) {
                              setAdditionalDiscount(
                                additionalDiscountTypeInput,
                                value,
                              );
                            } else {
                              setAdditionalDiscount(null, null);
                            }
                            setEditingAdditionalDiscount(false);
                            setAdditionalDiscountInput("");
                          } else if (e.key === "Escape") {
                            setEditingAdditionalDiscount(false);
                            setAdditionalDiscountInput("");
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
                            {additionalDiscountTypeInput === "PERCENT"
                              ? "%"
                              : "E£"}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-36 bg-[#0d1014] border-border"
                        >
                          <DropdownMenuItem
                            onClick={() =>
                              setAdditionalDiscountTypeInput("PERCENT")
                            }
                            className={`font-mono text-[10px] cursor-pointer ${
                              additionalDiscountTypeInput === "PERCENT"
                                ? "bg-[rgba(0,229,160,0.15)] text-green-500"
                                : "focus:bg-[rgba(0,229,160,0.1)] focus:text-green-500"
                            }`}
                          >
                            <span className="mr-2">📊</span>
                            Percent (%)
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              setAdditionalDiscountTypeInput("FIXED")
                            }
                            className={`font-mono text-[10px] cursor-pointer ${
                              additionalDiscountTypeInput === "FIXED"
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
                  </>
                ) : (
                  <>
                    <MonoText
                      size="xs"
                      color="muted"
                      uppercase
                      className="text-[9px]"
                    >
                      Add. Discount
                    </MonoText>
                    {additionalDiscountType && additionalDiscountValue ? (
                      <div className="flex items-center gap-1">
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-mono font-bold">
                          {additionalDiscountType === "PERCENT"
                            ? `${additionalDiscountValue}%`
                            : formatCurrency(additionalDiscountValue)}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setAdditionalDiscount(null, null)}
                          className="h-5 w-5 p-0 text-[10px] text-red-500 hover:text-red-400 hover:bg-red-500/10"
                        >
                          ×
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingAdditionalDiscount(true);
                          setAdditionalDiscountTypeInput("PERCENT");
                          setAdditionalDiscountInput("");
                        }}
                        className="h-6 px-2 text-[9px] text-muted-foreground hover:text-green-500 hover:bg-[rgba(0,229,160,0.1)] font-mono"
                      >
                        + Add
                      </Button>
                    )}
                  </>
                )}
              </div>

              {additionalDiscountAmount > 0 && (
                <div className="flex justify-between items-center">
                  <MonoText
                    size="xs"
                    color="muted"
                    uppercase
                    className="text-[9px] pl-3"
                  >
                    Amount
                  </MonoText>
                  <MonoText size="xs" className="text-[11px] text-amber-400">
                    −{formatCurrency(additionalDiscountAmount)}
                  </MonoText>
                </div>
              )}

              {/* Tax */}
              <div className="flex justify-between items-center">
                {editingTax ? (
                  <>
                    <MonoText
                      size="xs"
                      color="muted"
                      uppercase
                      className="text-[9px]"
                    >
                      Tax
                    </MonoText>
                    <div className="flex items-center gap-1">
                      <Input
                        type="text"
                        inputMode="decimal"
                        value={taxInput}
                        onChange={(e) => setTaxInput(e.target.value)}
                        placeholder="0"
                        className="h-7 w-16 text-[10px] font-mono text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            const value = parseFloat(taxInput);
                            if (!isNaN(value) && value > 0) {
                              setTaxRate(value);
                            } else {
                              setTaxRate(0);
                            }
                            setEditingTax(false);
                            setTaxInput("");
                          } else if (e.key === "Escape") {
                            setEditingTax(false);
                            setTaxInput("");
                          }
                        }}
                      />
                      <MonoText size="xs" className="text-[10px] w-4">
                        %
                      </MonoText>
                    </div>
                  </>
                ) : (
                  <>
                    <MonoText
                      size="xs"
                      color="muted"
                      uppercase
                      className="text-[9px]"
                    >
                      Tax
                    </MonoText>
                    {taxRate > 0 ? (
                      <div className="flex items-center gap-1">
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-mono font-bold">
                          {taxRate}%
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setTaxRate(0)}
                          className="h-5 w-5 p-0 text-[10px] text-red-500 hover:text-red-400 hover:bg-red-500/10"
                        >
                          ×
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingTax(true);
                          setTaxInput("");
                        }}
                        className="h-6 px-2 text-[9px] text-muted-foreground hover:text-green-500 hover:bg-[rgba(0,229,160,0.1)] font-mono"
                      >
                        + Add
                      </Button>
                    )}
                  </>
                )}
              </div>

              {tax > 0 && (
                <div className="flex justify-between items-center">
                  <MonoText
                    size="xs"
                    color="muted"
                    uppercase
                    className="text-[9px] pl-3"
                  >
                    Amount
                  </MonoText>
                  <MonoText size="xs" className="text-[11px] text-blue-400">
                    +{formatCurrency(tax)}
                  </MonoText>
                </div>
              )}

              <Separator className="bg-border" />
              <div className="flex justify-between items-center">
                <MonoText
                  size="xs"
                  color="primary"
                  uppercase
                  className="text-[10px]"
                >
                  Total
                </MonoText>
                <div className="text-xl font-bold text-green-500">
                  {formatCurrency(total)}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="font-mono text-[8px] tracking-[2.5px] uppercase text-muted-foreground mb-2">
            Payment Method
          </div>

          {/* Payment Input Section */}
          {selectedPaymentMethod && (
            <Card className="bg-card border-border mb-3 p-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between mb-2">
                  <MonoText
                    size="xs"
                    color="muted"
                    uppercase
                    className="text-[9px]"
                  >
                    {selectedPaymentMethod === "CASH"
                      ? "💵 Cash"
                      : selectedPaymentMethod === "CARD"
                        ? "💳 Card"
                        : selectedPaymentMethod === "INSURANCE"
                          ? "🏥 Insurance"
                          : "📱 Digital"}
                  </MonoText>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedPaymentMethod(null);
                      setPaymentAmount("");
                    }}
                    className="h-5 w-5 p-0 text-[10px] text-red-500 hover:text-red-400 hover:bg-red-500/10"
                  >
                    ×
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="0.00"
                    className="h-9 text-[11px] font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleAddPayment();
                      } else if (e.key === "Escape") {
                        setSelectedPaymentMethod(null);
                        setPaymentAmount("");
                      }
                    }}
                  />
                  <Button
                    onClick={handleAddPayment}
                    disabled={!paymentAmount || parseFloat(paymentAmount) <= 0}
                    className="h-9 px-3 text-[10px] bg-green-600 text-black hover:bg-[#00ffb3] disabled:opacity-50"
                  >
                    Add
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Payment Methods Grid */}
          <div className="grid grid-cols-2 gap-1.5 mb-3">
            {[
              { icon: "💳", label: "Card", method: "CARD" as const },
              { icon: "💵", label: "Cash", method: "CASH" as const },
              { icon: "🏥", label: "Insurance", method: "INSURANCE" as const },
              { icon: "📱", label: "Digital", method: "DIGITAL" as const },
            ].map((paymentMethod) => (
              <Button
                key={paymentMethod.method}
                variant="outline"
                onClick={() => handlePaymentMethodClick(paymentMethod.method)}
                disabled={remainingBalance <= 0}
                className={`h-12 flex flex-col items-center justify-center gap-0.5 bg-card border-border hover:border-green-500 hover:bg-[rgba(0,229,160,0.1)] disabled:opacity-50 disabled:cursor-not-allowed ${
                  selectedPaymentMethod === paymentMethod.method
                    ? "border-green-500 bg-[rgba(0,229,160,0.1)]"
                    : ""
                }`}
              >
                <span className="text-base">{paymentMethod.icon}</span>
                <MonoText size="xs" uppercase className="text-[8px]">
                  {paymentMethod.label}
                </MonoText>
              </Button>
            ))}
          </div>

          {/* Payment Breakdown */}
          {payments.length > 0 && (
            <Card className="bg-card border-border mb-3 p-3">
              <div className="space-y-2">
                <MonoText
                  size="xs"
                  color="muted"
                  uppercase
                  className="text-[9px] mb-2"
                >
                  Payments
                </MonoText>
                {payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[10px]">
                        {payment.method === "CASH"
                          ? "💵"
                          : payment.method === "CARD"
                            ? "💳"
                            : payment.method === "INSURANCE"
                              ? "🏥"
                              : "📱"}
                      </span>
                      <MonoText size="xs" className="text-[10px] capitalize">
                        {payment.method}
                      </MonoText>
                    </div>
                    <div className="flex items-center gap-2">
                      <MonoText
                        size="xs"
                        className="text-[11px] text-green-500"
                      >
                        {formatCurrency(payment.amount)}
                      </MonoText>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removePayment({ paymentId: payment.id })}
                        className="h-5 w-5 p-0 text-[10px] text-red-500 hover:text-red-400 hover:bg-red-500/10"
                      >
                        ×
                      </Button>
                    </div>
                  </div>
                ))}
                <Separator className="bg-border" />
                <div className="flex justify-between items-center">
                  <MonoText
                    size="xs"
                    color="muted"
                    uppercase
                    className="text-[9px]"
                  >
                    Total Paid
                  </MonoText>
                  <MonoText size="xs" className="text-[11px] text-green-500">
                    {formatCurrency(totalPaid)}
                  </MonoText>
                </div>
                {remainingBalance > 0 && (
                  <div className="flex justify-between items-center">
                    <MonoText
                      size="xs"
                      color="muted"
                      uppercase
                      className="text-[9px]"
                    >
                      Remaining
                    </MonoText>
                    <MonoText size="xs" className="text-[11px] text-amber-400">
                      {formatCurrency(remainingBalance)}
                    </MonoText>
                  </div>
                )}
                {changeDue > 0 && (
                  <div className="flex justify-between items-center">
                    <MonoText
                      size="xs"
                      color="muted"
                      uppercase
                      className="text-[9px]"
                    >
                      Change Due
                    </MonoText>
                    <MonoText
                      size="xs"
                      className="text-[13px] font-bold text-blue-400"
                    >
                      {formatCurrency(changeDue)}
                    </MonoText>
                  </div>
                )}
              </div>
            </Card>
          )}

          <div className="flex-1" />

          <div className="space-y-1.5 mb-3">
            <Button
              size="lg"
              disabled={cartItems.length === 0 || remainingBalance > 0}
              className="w-full font-mono text-[11px] tracking-[0.5px] uppercase bg-green-600 text-black hover:bg-[#00ffb3] h-11 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {remainingBalance > 0
                ? `Pay ${formatCurrency(remainingBalance)}`
                : "Complete Transaction"}
            </Button>
            <Button
              variant="outline"
              size="lg"
              disabled={cartItems.length === 0}
              onClick={() => setShowReceiptPreview(true)}
              className="w-full font-mono text-[11px] tracking-[0.5px] uppercase h-9 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Print Receipt
            </Button>
          </div>

          <Separator className="bg-border mb-3" />

          <StatsPanel
            title="Today's Stats"
            stats={[
              { value: 47, label: "Sales", color: "green" },
              { value: "E£2.8K", label: "Revenue", color: "green" },
            ]}
          />
        </div>
      </Page.Right>

      {/* POS Dock - Quick Actions */}
      <POSDock
        onSearchClick={() => {
          // Focus on product search input
          const searchInput = document.querySelector(
            'input[placeholder*="Search"]',
          ) as HTMLInputElement;
          searchInput?.focus();
        }}
        onCustomerClick={() => {
          // Focus on customer selector
          const customerButton = document.querySelector(
            '[aria-label*="Customer"]',
          ) as HTMLButtonElement;
          customerButton?.click();
        }}
        onPaymentClick={() => {
          // Scroll to payment section
          const paymentSection = document.querySelector(
            '[class*="Payment Methods"]',
          );
          paymentSection?.scrollIntoView({ behavior: "smooth" });
        }}
        onHoldClick={handleHoldTransaction}
        onViewHoldsClick={() => setShowHeldTransactions(true)}
        onReceiptClick={() => setShowReceiptPreview(true)}
        onCompleteClick={() => {
          if (cartItems.length > 0 && remainingBalance <= 0) {
            console.log("Complete transaction");
            // TODO: Implement complete transaction
          }
        }}
        onClearClick={() => {
          clearCart();
          clearPayments();
        }}
        remainingBalance={remainingBalance}
      />
    </Page>
  );
}
