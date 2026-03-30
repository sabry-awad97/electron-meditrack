import { z } from "zod";
import { productWithRelationsSchema } from "./product";
import { phoneTypeEnum } from "./phone";

/**
 * Minimal phone number schema for relations
 * Used in transactions to avoid circular dependencies
 */
const phoneNumberForRelationSchema = z.object({
  id: z.string(),
  number: z.string(),
  type: phoneTypeEnum,
  isPrimary: z.boolean(),
  isActive: z.boolean(),
  notes: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  staffMemberId: z.string().nullable(),
  customerId: z.string().nullable(),
});

/**
 * Staff Member schema for relations
 * Minimal fields needed for display in transactions
 */
const staffMemberForTransactionSchema = z.object({
  id: z.string(),
  employeeId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  position: z.string(),
  department: z.string().nullable(),
  branchId: z.string().nullable(),
  isActive: z.boolean(),
  phoneNumbers: z.array(phoneNumberForRelationSchema).nullable(),
});

/**
 * Branch schema for relations
 * Minimal fields needed for display in transactions
 */
const branchForTransactionSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  address: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  country: z.string().nullable(),
  postalCode: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  taxRate: z.number(),
  isActive: z.boolean(),
  isHeadquarters: z.boolean(),
});

/**
 * Customer schema for relations
 * Minimal fields needed for display in transactions
 */
const customerForTransactionSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  dateOfBirth: z.coerce.date().nullable(),
  address: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  postalCode: z.string().nullable(),
  notes: z.string().nullable(),
  lastVisit: z.coerce.date().nullable(),
  totalPurchases: z.number(),
  loyaltyPoints: z.number(),
  isActive: z.boolean(),
  phoneNumbers: z.array(phoneNumberForRelationSchema).nullable(),
});

/**
 * Cart Item Schema
 * Represents an item in the shopping cart with unit information
 */
export const cartItemSchema = z.object({
  cartItemId: z.string(), // Unique identifier for this cart item row
  id: z.string(), // Product ID
  name: z.string(),
  sku: z.string(),
  price: z.number(),
  quantity: z.number(),
  unitId: z.string(),
  unitQuantity: z.number(),
  unitName: z.string(),
  baseStock: z.number(), // Available stock in base units
  locationCode: z.string().nullable(), // Location code for display (e.g., "A1", "Fridge-1")
  companyName: z.string().nullable(), // Company/manufacturer name for display
  notes: z.string().nullable(), // Product notes
  // Batch information
  batchId: z.string().nullable(),
  batchNumber: z.string().nullable(),
  expiryDate: z.string().nullable(),
  purchasePrice: z.number().nullable(), // Purchase price per current unit
  basePurchasePrice: z.number().nullable(), // Purchase price per base unit (for recalculation)
  // Discount information
  discountType: z.enum(["PERCENT", "FIXED"]).nullable(),
  discountValue: z.number().nullable(), // Percentage (0-100) or fixed amount
  // Priority
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]).nullable(),
});

export type CartItem = z.infer<typeof cartItemSchema>;

/**
 * Add Product Parameters Schema
 */
export const addProductParamsSchema = z.object({
  product: productWithRelationsSchema,
  baseQuantity: z.number(),
  unitId: z.string(),
  unitQuantity: z.number(),
  unitName: z.string(),
  unitPrice: z.number(),
  baseStock: z.number(),
  locationCode: z.string().nullable(), // Location code for display
  companyName: z.string().nullable(), // Company name for display
  notes: z.string().nullable(), // Product notes
  batchId: z.string().nullable(),
  batchNumber: z.string().nullable(),
  expiryDate: z.string().nullable(),
  purchasePrice: z.number().nullable(),
  basePurchasePrice: z.number().nullable(),
  discountType: z.enum(["PERCENT", "FIXED"]).nullable(),
  discountValue: z.number().nullable(),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]).nullable(),
});

export type AddProductParams = z.infer<typeof addProductParamsSchema>;

/**
 * Update Quantity Parameters Schema
 */
export const updateQuantityParamsSchema = z.object({
  cartItemId: z.string(),
  delta: z.number(),
});

export type UpdateQuantityParams = z.infer<typeof updateQuantityParamsSchema>;

/**
 * Change Unit Parameters Schema
 */
export const changeUnitParamsSchema = z.object({
  cartItemId: z.string(),
  newUnitId: z.string(),
  newUnitName: z.string(),
  newUnitPrice: z.number(),
  conversionFactor: z.number(),
});

export type ChangeUnitParams = z.infer<typeof changeUnitParamsSchema>;

/**
 * Change Batch Parameters Schema
 */
export const changeBatchParamsSchema = z.object({
  cartItemId: z.string(),
  newBatchId: z.string(),
  newBatchNumber: z.string(),
  newExpiryDate: z.string(),
  newPurchasePrice: z.number(),
});

export type ChangeBatchParams = z.infer<typeof changeBatchParamsSchema>;

/**
 * Remove Item Parameters Schema
 */
export const removeItemParamsSchema = z.object({
  cartItemId: z.string(),
});

export type RemoveItemParams = z.infer<typeof removeItemParamsSchema>;

/**
 * Apply Discount Parameters Schema
 */
export const applyDiscountParamsSchema = z.object({
  cartItemId: z.string(),
  discountType: z.enum(["PERCENT", "FIXED"]),
  discountValue: z.number(),
});

export type ApplyDiscountParams = z.infer<typeof applyDiscountParamsSchema>;

/**
 * Remove Discount Parameters Schema
 */
export const removeDiscountParamsSchema = z.object({
  cartItemId: z.string(),
});

export type RemoveDiscountParams = z.infer<typeof removeDiscountParamsSchema>;

/**
 * Set Priority Parameters Schema
 */
export const setPriorityParamsSchema = z.object({
  cartItemId: z.string(),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]).nullable(),
});

export type SetPriorityParams = z.infer<typeof setPriorityParamsSchema>;

/**
 * Add Product Input Parameters Schema
 * Used for UI components that add products (before unit name/price calculation)
 */
export const addProductInputParamsSchema = z.object({
  product: productWithRelationsSchema,
  baseQuantity: z.number(),
  unitId: z.string(),
  unitQuantity: z.number(),
  baseStock: z.number(),
  locationCode: z.string().nullable(), // Location code for display
  companyName: z.string().nullable(), // Company name for display
  notes: z.string().nullable(), // Product notes
  batchId: z.string().nullable(),
  batchNumber: z.string().nullable(),
  expiryDate: z.string().nullable(),
  purchasePrice: z.number().nullable(),
  basePurchasePrice: z.number().nullable(),
  discountType: z.enum(["PERCENT", "FIXED"]).nullable(),
  discountValue: z.number().nullable(),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]).nullable(),
});

export type AddProductInputParams = z.infer<typeof addProductInputParamsSchema>;

/**
 * Update Note Parameters Schema
 */
export const updateNoteParamsSchema = z.object({
  cartItemId: z.string(),
  notes: z.string().nullable(),
});

export type UpdateNoteParams = z.infer<typeof updateNoteParamsSchema>;

/**
 * Payment Schema
 * Represents a payment method and amount for a transaction
 */
export const paymentSchema = z.object({
  id: z.string(), // Unique identifier for this payment
  method: z.enum(["CASH", "CARD", "INSURANCE", "DIGITAL"]),
  amount: z.number().positive(),
  reference: z.string().nullable(), // For card/digital transactions (transaction ID, check number, etc.)
});

export type Payment = z.infer<typeof paymentSchema>;

/**
 * Add Payment Parameters Schema
 */
export const addPaymentParamsSchema = z.object({
  method: z.enum(["CASH", "CARD", "INSURANCE", "DIGITAL"]),
  amount: z.number().positive(),
  reference: z.string().nullable(),
});

export type AddPaymentParams = z.infer<typeof addPaymentParamsSchema>;

/**
 * Remove Payment Parameters Schema
 */
export const removePaymentParamsSchema = z.object({
  paymentId: z.string(),
});

export type RemovePaymentParams = z.infer<typeof removePaymentParamsSchema>;

/**
 * Order Line Item Schema (for held transactions)
 * Includes denormalized data for cart restoration
 */
const orderLineItemSchema = z.object({
  // Database fields
  id: z.string(), // This maps to cartItemId in CartItem
  heldTransactionId: z.string(),
  productId: z.string(),
  unitId: z.string(),
  batchId: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  // CartItem fields (denormalized in DB for restoration)
  name: z.string(),
  sku: z.string(),
  price: z.number(),
  quantity: z.number(),
  unitQuantity: z.number(),
  unitName: z.string(),
  baseStock: z.number(),
  locationCode: z.string().nullable(),
  companyName: z.string().nullable(),
  notes: z.string().nullable(),
  batchNumber: z.string().nullable(),
  expiryDate: z.string().nullable(),
  unitPrice: z.number(),
  purchasePrice: z.number().nullable(),
  basePurchasePrice: z.number().nullable(),
  discountType: z.enum(["PERCENT", "FIXED"]).nullable(),
  discountValue: z.number().nullable(),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]).nullable(),
  // Relations (from includes)
  product: z.any(),
  batch: z.any(),
  unit: z.any(),
});

/**
 * Held Transaction Payment Schema (for database records)
 */
const heldTransactionPaymentSchema = z.object({
  id: z.string(),
  heldTransactionId: z.string().nullable(),
  saleTransactionId: z.string().nullable(),
  method: z.enum(["CASH", "CARD", "INSURANCE", "DIGITAL"]),
  amount: z.number(),
  reference: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

/**
 * Held Transaction Schema
 * Represents a transaction that has been held for later completion
 * Matches Prisma HeldTransaction model structure with includes
 */
export const heldTransactionSchema = z.object({
  id: z.string(),
  branchId: z.string(),
  holdNumber: z.string(),
  customerId: z.string().nullable(),
  cashierId: z.string(),
  registerId: z.string(),
  taxRate: z.number(),
  additionalDiscountType: z.enum(["PERCENT", "FIXED"]).nullable(),
  additionalDiscountValue: z.number().nullable(),
  subtotal: z.number(),
  total: z.number(),
  itemCount: z.number(),
  status: z.enum(["HELD", "RESUMED", "EXPIRED", "COMPLETED", "CANCELLED"]),
  resumedAt: z.coerce.date().nullable(),
  resumedBy: z.string().nullable(),
  expiresAt: z.coerce.date(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  orderLineItems: z.array(orderLineItemSchema),
  payments: z.array(heldTransactionPaymentSchema),
  customer: customerForTransactionSchema.nullable(),
  cashier: staffMemberForTransactionSchema,
  branch: branchForTransactionSchema,
});

export type HeldTransaction = z.infer<typeof heldTransactionSchema>;

/**
 * Held Transaction List Schema
 */
export const heldTransactionListSchema = z.array(heldTransactionSchema);

export type HeldTransactionList = z.infer<typeof heldTransactionListSchema>;

/**
 * Hold Transaction Cart Item Schema
 * Represents cart items when holding a transaction (matches data service expectations)
 * Includes all denormalized fields for cart restoration
 */
export const holdTransactionCartItemSchema = z.object({
  productId: z.string(),
  unitId: z.string(),
  batchId: z.string().nullable(),
  quantity: z.number(),
  unitQuantity: z.number(),
  unitPrice: z.number(),
  purchasePrice: z.number().nullable(),
  basePurchasePrice: z.number().nullable(),
  discountType: z.enum(["PERCENT", "FIXED"]).nullable(),
  discountValue: z.number().nullable(),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]).nullable(),
  notes: z.string().nullable(),
  // Denormalized fields for cart restoration
  name: z.string(),
  sku: z.string(),
  price: z.number(),
  unitName: z.string(),
  baseStock: z.number(),
  locationCode: z.string().nullable(),
  companyName: z.string().nullable(),
  batchNumber: z.string().nullable(),
  expiryDate: z.string().nullable(),
});

export type HoldTransactionCartItem = z.infer<
  typeof holdTransactionCartItemSchema
>;

/**
 * Hold Transaction Payment Schema
 * Represents payments when holding a transaction (matches data service expectations)
 */
export const holdTransactionPaymentSchema = z.object({
  method: z.enum(["CASH", "CARD", "INSURANCE", "DIGITAL"]),
  amount: z.number(),
  reference: z.string().nullable(),
});

export type HoldTransactionPayment = z.infer<
  typeof holdTransactionPaymentSchema
>;

/**
 * Hold Transaction Input Schema
 */
export const holdTransactionInputSchema = z.object({
  branchId: z.string(),
  cashierId: z.string(),
  registerId: z.string(),
  customerId: z.string().nullable(),
  taxRate: z.number(),
  additionalDiscountType: z.enum(["PERCENT", "FIXED"]).nullable(),
  additionalDiscountValue: z.number().nullable(),
  subtotal: z.number(),
  total: z.number(),
  itemCount: z.number(),
  cartItems: z.array(holdTransactionCartItemSchema),
  payments: z.array(holdTransactionPaymentSchema),
});

export type HoldTransactionInput = z.infer<typeof holdTransactionInputSchema>;

/**
 * Resume Transaction Response Schema
 */
export const resumeTransactionResponseSchema = z.object({
  success: z.boolean(),
  transaction: heldTransactionSchema.nullable(),
  message: z.string().nullable(),
});

export type ResumeTransactionResponse = z.infer<
  typeof resumeTransactionResponseSchema
>;
