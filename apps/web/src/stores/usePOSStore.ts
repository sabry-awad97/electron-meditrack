import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { nanoid } from "nanoid";
import type {
  Customer,
  CartItem,
  AddProductParams,
  UpdateQuantityParams,
  ChangeUnitParams,
  ChangeBatchParams,
  RemoveItemParams,
  ApplyDiscountParams,
  RemoveDiscountParams,
  SetPriorityParams,
  Payment,
  AddPaymentParams,
  RemovePaymentParams,
} from "@meditrack/schema";

interface POSState {
  // State
  cartItems: CartItem[];
  selectedCustomer: Customer | null;
  taxRate: number; // Tax rate as percentage (0-100)
  additionalDiscountType: "PERCENT" | "FIXED" | null;
  additionalDiscountValue: number | null;
  payments: Payment[]; // Payment methods and amounts

  // Actions
  addProduct: (params: AddProductParams) => void;
  updateQuantity: (params: UpdateQuantityParams) => void;
  changeUnit: (params: ChangeUnitParams) => void;
  changeBatch: (params: ChangeBatchParams) => void;
  removeItem: (params: RemoveItemParams) => void;
  applyDiscount: (params: ApplyDiscountParams) => void;
  removeDiscount: (params: RemoveDiscountParams) => void;
  setPriority: (params: SetPriorityParams) => void;
  clearCart: () => void;
  setCustomer: (customer: Customer | null) => void;
  setTaxRate: (rate: number) => void;
  setAdditionalDiscount: (
    type: "PERCENT" | "FIXED" | null,
    value: number | null,
  ) => void;
  addPayment: (params: AddPaymentParams) => void;
  removePayment: (params: RemovePaymentParams) => void;
  clearPayments: () => void;
  loadHeldTransaction: (transaction: {
    cartItems: CartItem[];
    selectedCustomer: Customer | null;
    taxRate: number;
    additionalDiscountType: "PERCENT" | "FIXED" | null;
    additionalDiscountValue: number | null;
    payments: Payment[];
  }) => void;
  resetStore: () => void;
}

export const usePOSStore = create<POSState>()(
  immer((set) => ({
    // Initial state
    cartItems: [],
    selectedCustomer: null,
    taxRate: 0, // Default 0% tax
    additionalDiscountType: null,
    additionalDiscountValue: null,
    payments: [], // No payments initially

    // Actions
    addProduct: ({
      product,
      baseQuantity,
      unitId,
      unitQuantity,
      unitName,
      unitPrice,
      baseStock,
      locationCode,
      companyName,
      notes,
      batchId,
      batchNumber,
      expiryDate,
      purchasePrice,
      basePurchasePrice,
      discountType,
      discountValue,
      priority,
    }) =>
      set((state) => {
        // ALWAYS create a new row for each scan
        // This allows users to select different batches for each row
        // Even if the same batch is auto-selected, user might want to change it
        state.cartItems.push({
          cartItemId: nanoid(),
          id: product.id,
          name: product.name,
          sku: product.sku,
          price: unitPrice,
          quantity: baseQuantity,
          unitId,
          unitQuantity,
          unitName,
          baseStock,
          locationCode,
          companyName,
          notes,
          batchId,
          batchNumber,
          expiryDate,
          purchasePrice,
          basePurchasePrice,
          discountType,
          discountValue,
          priority,
        });
      }),

    updateQuantity: ({ cartItemId, delta }) =>
      set((state) => {
        const itemIndex = state.cartItems.findIndex(
          (item) => item.cartItemId === cartItemId,
        );

        if (itemIndex !== -1) {
          const item = state.cartItems[itemIndex];

          // Calculate ratio BEFORE modifying unitQuantity
          const ratio = item.quantity / item.unitQuantity;
          const newUnitQuantity = item.unitQuantity + delta;

          if (newUnitQuantity <= 0) {
            // Remove item if quantity becomes 0 or negative
            state.cartItems.splice(itemIndex, 1);
          } else {
            // Update unit quantity
            item.unitQuantity = newUnitQuantity;
            // Update base quantity proportionally using the ratio
            item.quantity = Math.round(newUnitQuantity * ratio);
          }
        }
      }),

    changeUnit: ({
      cartItemId,
      newUnitId,
      newUnitName,
      newUnitPrice,
      conversionFactor,
    }) =>
      set((state) => {
        const itemIndex = state.cartItems.findIndex(
          (item) => item.cartItemId === cartItemId,
        );

        if (itemIndex !== -1) {
          const item = state.cartItems[itemIndex];

          // Keep the same unit quantity (10 boxes → 10 strips)
          // Customer is changing their mind about the unit, not the quantity
          // Recalculate base quantity based on new unit
          const newBaseQuantity = item.unitQuantity * conversionFactor;

          // Calculate purchase price per new unit from base purchase price
          // This ensures accuracy even when changing units multiple times
          const newPurchasePrice = item.basePurchasePrice
            ? item.basePurchasePrice * conversionFactor
            : null;

          // Update item with new unit
          item.unitId = newUnitId;
          item.unitName = newUnitName;
          item.quantity = newBaseQuantity;
          item.price = newUnitPrice;
          item.purchasePrice = newPurchasePrice;
        }
      }),

    changeBatch: ({
      cartItemId,
      newBatchId,
      newBatchNumber,
      newExpiryDate,
      newPurchasePrice,
    }) =>
      set((state) => {
        const itemIndex = state.cartItems.findIndex(
          (item) => item.cartItemId === cartItemId,
        );

        if (itemIndex !== -1) {
          const item = state.cartItems[itemIndex];

          // Update batch information
          item.batchId = newBatchId;
          item.batchNumber = newBatchNumber;
          item.expiryDate = newExpiryDate;
          item.purchasePrice = newPurchasePrice;
        }
      }),

    removeItem: ({ cartItemId }) =>
      set((state) => {
        const itemIndex = state.cartItems.findIndex(
          (item) => item.cartItemId === cartItemId,
        );
        if (itemIndex !== -1) {
          state.cartItems.splice(itemIndex, 1);
        }
      }),

    applyDiscount: ({ cartItemId, discountType, discountValue }) =>
      set((state) => {
        const itemIndex = state.cartItems.findIndex(
          (item) => item.cartItemId === cartItemId,
        );

        if (itemIndex !== -1) {
          const item = state.cartItems[itemIndex];
          item.discountType = discountType;
          item.discountValue = discountValue;
        }
      }),

    removeDiscount: ({ cartItemId }) =>
      set((state) => {
        const itemIndex = state.cartItems.findIndex(
          (item) => item.cartItemId === cartItemId,
        );

        if (itemIndex !== -1) {
          const item = state.cartItems[itemIndex];
          item.discountType = null;
          item.discountValue = null;
        }
      }),

    setPriority: ({ cartItemId, priority }) =>
      set((state) => {
        const itemIndex = state.cartItems.findIndex(
          (item) => item.cartItemId === cartItemId,
        );

        if (itemIndex !== -1) {
          const item = state.cartItems[itemIndex];
          item.priority = priority;
        }
      }),

    clearCart: () =>
      set((state) => {
        state.cartItems = [];
      }),

    setCustomer: (customer) =>
      set((state) => {
        state.selectedCustomer = customer;
      }),

    setTaxRate: (rate) =>
      set((state) => {
        state.taxRate = Math.max(0, Math.min(100, rate)); // Clamp between 0-100
      }),

    setAdditionalDiscount: (type, value) =>
      set((state) => {
        state.additionalDiscountType = type;
        state.additionalDiscountValue = value;
      }),

    addPayment: ({ method, amount, reference }) =>
      set((state) => {
        state.payments.push({
          id: nanoid(),
          method,
          amount,
          reference,
        });
      }),

    removePayment: ({ paymentId }) =>
      set((state) => {
        const paymentIndex = state.payments.findIndex(
          (payment) => payment.id === paymentId,
        );
        if (paymentIndex !== -1) {
          state.payments.splice(paymentIndex, 1);
        }
      }),

    clearPayments: () =>
      set((state) => {
        state.payments = [];
      }),

    loadHeldTransaction: ({
      cartItems,
      selectedCustomer,
      taxRate,
      additionalDiscountType,
      additionalDiscountValue,
      payments,
    }) =>
      set((state) => {
        state.cartItems = cartItems;
        state.selectedCustomer = selectedCustomer;
        state.taxRate = taxRate;
        state.additionalDiscountType = additionalDiscountType;
        state.additionalDiscountValue = additionalDiscountValue;
        state.payments = payments;
      }),

    resetStore: () =>
      set((state) => {
        state.cartItems = [];
        state.selectedCustomer = null;
        state.taxRate = 0;
        state.additionalDiscountType = null;
        state.additionalDiscountValue = null;
        state.payments = [];
      }),
  })),
);
