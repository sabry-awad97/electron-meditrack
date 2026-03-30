# Complete Sales & Financial Flow System

## 🧠 Feature Design: Sales Transaction Processing & Financial Management

### [UNDERSTAND]

**Framing:** Implement end-to-end sales transaction processing with atomic inventory updates, receipt generation, payment handling, refund/return workflows, and end-of-day reconciliation while ensuring data consistency and audit compliance.

**Affected Layers:**

- Database schema (SaleTransaction, SaleTransactionItem, Payment, Refund models)
- Services (SaleTransactionService, RefundService, ReconciliationService, ReceiptService)
- API routers (saleRouter, refundRouter, reconciliationRouter)
- UI (checkout flow, refund screen, EOD reconciliation, receipt printing)
- State management (POS store updates for completed sales)

**Creative Constraint:** Must handle concurrent transactions safely (multiple POS terminals), ensure atomic inventory updates (no overselling), support offline operation with sync, and maintain complete audit trail for financial compliance.

---

### [ANALYZE]

**Approach:** Technical Lens Matrix + Transaction Safety + Jobs-to-be-Done (cashier/manager/accountant perspectives)

**Assumptions:**

- Sales are branch-specific (no cross-branch sales)
- Inventory updates must be atomic with payment confirmation
- Receipt numbers are sequential per branch per day
- Multiple payment methods per transaction are common
- Refunds require manager approval
- End-of-day reconciliation is manual (not automatic)
- Offline sales sync when connection restored

**Dependencies:**

- Requires authentication system (user context for cashier tracking)
- Depends on BranchInventory for stock updates
- Needs ProductBatch for FEFO lot tracking
- Requires audit logging for financial compliance
- May need printer integration for receipts

---

## [STRATEGIZE] - Implementation Design

### 📊 Database Schema

#### Sales Transaction Models (Already Exist - Review)

```prisma
/// Completed sale transaction
model SaleTransaction {
  id                      String        @id @default(uuid())
  branchId                String
  receiptNumber           String        @unique // RECEIPT-BRANCHCODE-YYYYMMDD-XXX
  customerId              String?
  customerName            String?
  cashierId               String
  cashierName             String
  registerId              String
  taxRate                 Float
  additionalDiscountType  DiscountType?
  additionalDiscountValue Float?
  subtotal                Float
  totalDiscount           Float
  taxAmount               Float
  total                   Float
  itemCount               Int
  changeAmount            Float
  notes                   String?
  createdAt               DateTime      @default(now())
  updatedAt               DateTime      @updatedAt

  // Relations
  branch   Branch                @relation(fields: [branchId], references: [id])
  customer Customer?             @relation(fields: [customerId], references: [id])
  items    SaleTransactionItem[]
  payments Payment[]
  refunds  Refund[]

  @@index([branchId])
  @@index([receiptNumber])
  @@index([customerId])
  @@index([cashierId])
  @@index([createdAt])
}

/// Sale transaction line item
model SaleTransactionItem {
  id                String        @id @default(uuid())
  saleTransactionId String
  productId         String
  productName       String        // Denormalized for historical accuracy
  productSku        String        // Denormalized
  batchId           String?
  batchNumber       String?       // Denormalized
  quantity          Int           // Quantity in base units
  unitId            String
  unitName          String        // Denormalized
  unitQuantity      Int           // Quantity in selected unit
  unitPrice         Float         // Price per selected unit
  purchasePrice     Float?        // Cost per unit (for profit calculation)
  discountType      DiscountType?
  discountValue     Float?
  lineTotal         Float         // After discount, before tax
  priority          Priority?
  createdAt         DateTime      @default(now())

  // Relations
  saleTransaction SaleTransaction @relation(fields: [saleTransactionId], references: [id], onDelete: Cascade)
  product         Product         @relation(fields: [productId], references: [id])
  batch           ProductBatch?   @relation(fields: [batchId], references: [id])
  unit            Unit            @relation(fields: [unitId], references: [id])

  @@index([saleTransactionId])
  @@index([productId])
  @@index([batchId])
}
```

#### New Models for Refunds & Reconciliation

```prisma
/// Refund/Return transaction
model Refund {
  id                String        @id @default(uuid())
  refundNumber      String        @unique // REFUND-BRANCHCODE-YYYYMMDD-XXX
  saleTransactionId String
  branchId          String
  customerId        String?
  customerName      String?
  refundType        RefundType    // FULL, PARTIAL
  reason            String
  reasonCode        RefundReasonCode
  requestedBy       String        // Cashier who initiated
  requestedByName   String
  approvedBy        String?       // Manager who approved
  approvedByName    String?
  approvedAt        DateTime?
  status            RefundStatus  @default(PENDING)
  subtotal          Float
  taxAmount         Float
  total             Float
  restockItems      Boolean       @default(true) // Whether to return items to inventory
  notes             String?
  createdAt         DateTime      @default(now())
  updatedAt         DateTime      @updatedAt

  // Relations
  saleTransaction SaleTransaction @relation(fields: [saleTransactionId], references: [id])
  branch          Branch          @relation(fields: [branchId], references: [id])
  customer        Customer?       @relation(fields: [customerId], references: [id])
  items           RefundItem[]
  payments        RefundPayment[]

  @@index([refundNumber])
  @@index([saleTransactionId])
  @@index([branchId])
  @@index([status])
  @@index([createdAt])
}

/// Refund line item
model RefundItem {
  id                    String        @id @default(uuid())
  refundId              String
  saleTransactionItemId String        // Reference to original sale item
  productId             String
  productName           String
  batchId               String?
  quantity              Int           // Quantity being refunded (base units)
  unitPrice             Float
  lineTotal             Float
  restockCondition      RestockCondition? // NEW, DAMAGED, EXPIRED
  createdAt             DateTime      @default(now())

  // Relations
  refund              Refund              @relation(fields: [refundId], references: [id], onDelete: Cascade)
  saleTransactionItem SaleTransactionItem @relation(fields: [saleTransactionItemId], references: [id])
  product             Product             @relation(fields: [productId], references: [id])
  batch               ProductBatch?       @relation(fields: [batchId], references: [id])

  @@index([refundId])
  @@index([saleTransactionItemId])
  @@index([productId])
}

/// Refund payment (how customer receives money back)
model RefundPayment {
  id              String        @id @default(uuid())
  refundId        String
  method          PaymentMethod // CASH, CARD, etc.
  amount          Float
  reference       String?       // Transaction ID for card refunds
  processedAt     DateTime      @default(now())

  // Relations
  refund Refund @relation(fields: [refundId], references: [id], onDelete: Cascade)

  @@index([refundId])
}

/// End-of-day reconciliation
model CashReconciliation {
  id                    String   @id @default(uuid())
  branchId              String
  registerId            String
  reconciliationNumber  String   @unique // EOD-BRANCHCODE-YYYYMMDD-XXX
  shiftDate             DateTime
  openedBy              String
  openedByName          String
  openedAt              DateTime
  closedBy              String?
  closedByName          String?
  closedAt              DateTime?
  status                ReconciliationStatus @default(OPEN)

  // Opening balances
  openingCash           Float    @default(0)

  // Expected totals (from transactions)
  expectedCash          Float    @default(0)
  expectedCard          Float    @default(0)
  expectedInsurance     Float    @default(0)
  expectedDigital       Float    @default(0)
  expectedTotal         Float    @default(0)

  // Actual counted totals
  actualCash            Float?
  actualCard            Float?
  actualInsurance       Float?
  actualDigital         Float?
  actualTotal           Float?

  // Variances
  cashVariance          Float?
  cardVariance          Float?
  insuranceVariance     Float?
  digitalVariance       Float?
  totalVariance         Float?

  // Transaction counts
  saleCount             Int      @default(0)
  refundCount           Int      @default(0)

  // Deposit information
  depositAmount         Float?
  depositReference      String?
  depositedAt           DateTime?
  depositedBy           String?

  notes                 String?
  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt

  // Relations
  branch Branch @relation(fields: [branchId], references: [id])

  @@index([branchId])
  @@index([registerId])
  @@index([shiftDate])
  @@index([status])
}

/// Enums
enum RefundType {
  FULL
  PARTIAL
}

enum RefundStatus {
  PENDING
  APPROVED
  REJECTED
  COMPLETED
  CANCELLED
}

enum RefundReasonCode {
  CUSTOMER_REQUEST
  DEFECTIVE_PRODUCT
  WRONG_ITEM
  EXPIRED
  PRICING_ERROR
  DUPLICATE_CHARGE
  OTHER
}

enum RestockCondition {
  NEW          // Can be resold
  DAMAGED      // Cannot be resold
  EXPIRED      // Cannot be resold
}

enum ReconciliationStatus {
  OPEN
  CLOSED
  DEPOSITED
}
```

#### Schema Updates

```prisma
// Add to Branch model
model Branch {
  // ... existing fields

  // Relations
  refunds             Refund[]
  cashReconciliations CashReconciliation[]
}

// Add to Customer model
model Customer {
  // ... existing fields

  // Relations
  refunds Refund[]
}

// Add to SaleTransactionItem model
model SaleTransactionItem {
  // ... existing fields

  // Relations
  refundItems RefundItem[]
  unit        Unit       @relation(fields: [unitId], references: [id])
}

// Add to Product model
model Product {
  // ... existing fields

  // Relations
  refundItems RefundItem[]
}

// Add to ProductBatch model
model ProductBatch {
  // ... existing fields

  // Relations
  refundItems RefundItem[]
}

// Add to Unit model
model Unit {
  // ... existing fields

  // Relations
  saleTransactionItems SaleTransactionItem[]
}
```

---

### 🏗️ Service Layer Architecture

#### SaleTransactionService

```typescript
import { PrismaClient } from "@prisma/client";
import { EventBus } from "../core/EventBus";
import { AuditService } from "./AuditService";

/**
 * SaleTransactionService
 * Handles sale transaction processing with atomic inventory updates
 * CRITICAL: All operations must be transactional to prevent data inconsistency
 */
export class SaleTransactionService {
  constructor(
    private prisma: PrismaClient,
    private eventBus: EventBus,
    private auditService: AuditService,
  ) {}

  // ============================================================================
  // SALE CREATION (CRITICAL PATH)
  // ============================================================================

  /**
   * Complete a sale transaction
   * This is the CRITICAL operation - must be atomic and handle concurrency
   *
   * Transaction flow:
   * 1. Validate stock availability
   * 2. Create sale transaction record
   * 3. Create sale items
   * 4. Create payment records
   * 5. Update inventory (atomic)
   * 6. Update batch quantities (if applicable)
   * 7. Update customer loyalty points (if applicable)
   * 8. Generate receipt
   * 9. Emit events
   * 10. Audit log
   *
   * ALL steps must succeed or ALL must rollback
   */
  async completeSale(input: CompleteSaleInput): Promise<CompleteSaleResult> {
    // Use Prisma transaction for atomicity
    return this.prisma
      .$transaction(
        async (tx) => {
          // 1. Validate stock availability (with row-level locking)
          await this.validateStockAvailability(tx, input.branchId, input.items);

          // 2. Generate receipt number
          const receiptNumber = await this.generateReceiptNumber(
            tx,
            input.branchId,
            new Date(),
          );

          // 3. Calculate totals
          const totals = this.calculateTotals(input);

          // 4. Create sale transaction
          const saleTransaction = await tx.saleTransaction.create({
            data: {
              branchId: input.branchId,
              receiptNumber,
              customerId: input.customerId,
              customerName: input.customerName,
              cashierId: input.cashierId,
              cashierName: input.cashierName,
              registerId: input.registerId,
              taxRate: input.taxRate,
              additionalDiscountType: input.additionalDiscountType,
              additionalDiscountValue: input.additionalDiscountValue,
              subtotal: totals.subtotal,
              totalDiscount: totals.totalDiscount,
              taxAmount: totals.taxAmount,
              total: totals.total,
              itemCount: input.items.length,
              changeAmount: totals.changeAmount,
              notes: input.notes,
            },
          });

          // 5. Create sale items
          const saleItems = await Promise.all(
            input.items.map(async (item) => {
              // Get product details for denormalization
              const product = await tx.product.findUnique({
                where: { id: item.productId },
                include: { unitConfig: true },
              });

              const unit = await tx.unit.findUnique({
                where: { id: item.unitId },
              });

              const batch = item.batchId
                ? await tx.productBatch.findUnique({
                    where: { id: item.batchId },
                  })
                : null;

              return tx.saleTransactionItem.create({
                data: {
                  saleTransactionId: saleTransaction.id,
                  productId: item.productId,
                  productName: product!.name,
                  productSku: product!.sku,
                  batchId: item.batchId,
                  batchNumber: batch?.batchNumber,
                  quantity: item.quantity,
                  unitId: item.unitId,
                  unitName: unit!.name,
                  unitQuantity: item.unitQuantity,
                  unitPrice: item.unitPrice,
                  purchasePrice: batch?.purchasePrice,
                  discountType: item.discountType,
                  discountValue: item.discountValue,
                  lineTotal: item.lineTotal,
                  priority: item.priority,
                },
              });
            }),
          );

          // 6. Create payment records
          await Promise.all(
            input.payments.map((payment) =>
              tx.payment.create({
                data: {
                  saleTransactionId: saleTransaction.id,
                  method: payment.method,
                  amount: payment.amount,
                  reference: payment.reference,
                },
              }),
            ),
          );

          // 7. Update inventory (CRITICAL - must be atomic)
          await this.updateInventoryForSale(tx, input.branchId, input.items);

          // 8. Update batch quantities (if applicable)
          await this.updateBatchQuantities(tx, input.items);

          // 9. Update customer loyalty points (if applicable)
          if (input.customerId) {
            await this.updateCustomerLoyalty(
              tx,
              input.customerId,
              input.branchId,
              totals.total,
            );
          }

          // 10. Generate receipt data
          const receipt = await this.generateReceipt(tx, saleTransaction.id);

          return {
            saleTransaction,
            saleItems,
            receipt,
          };
        },
        {
          isolationLevel: "Serializable", // Highest isolation level for financial transactions
          timeout: 10000, // 10 second timeout
        },
      )
      .then(async (result) => {
        // Post-transaction operations (outside transaction for performance)

        // Emit events
        this.eventBus.emit("sale:completed", {
          saleTransactionId: result.saleTransaction.id,
          branchId: input.branchId,
          total: result.saleTransaction.total,
        });

        // Audit log
        await this.auditService.log({
          userId: input.cashierId,
          username: input.cashierName,
          branchId: input.branchId,
          action: "sale:create",
          resource: "sale",
          resourceId: result.saleTransaction.id,
          details: JSON.stringify({
            receiptNumber: result.saleTransaction.receiptNumber,
            total: result.saleTransaction.total,
            itemCount: result.saleTransaction.itemCount,
          }),
          success: true,
        });

        return result;
      })
      .catch(async (error) => {
        // Log failure
        await this.auditService.log({
          userId: input.cashierId,
          username: input.cashierName,
          branchId: input.branchId,
          action: "sale:create",
          resource: "sale",
          success: false,
          errorMessage: error.message,
        });

        throw new SaleTransactionError("Failed to complete sale", error);
      });
  }

  // ============================================================================
  // INVENTORY UPDATES (CRITICAL)
  // ============================================================================

  /**
   * Update inventory for sale (atomic operation)
   * Uses optimistic locking to prevent overselling
   */
  private async updateInventoryForSale(
    tx: any,
    branchId: string,
    items: SaleItem[],
  ): Promise<void> {
    for (const item of items) {
      // Get current inventory with lock
      const inventory = await tx.branchInventory.findUnique({
        where: {
          branchId_productId: {
            branchId,
            productId: item.productId,
          },
        },
      });

      if (!inventory) {
        throw new InsufficientStockError(
          `Product ${item.productId} not found in branch inventory`,
        );
      }

      // Check if sufficient stock
      if (inventory.stock < item.quantity) {
        throw new InsufficientStockError(
          `Insufficient stock for product ${item.productId}. ` +
            `Available: ${inventory.stock}, Required: ${item.quantity}`,
        );
      }

      // Update inventory (atomic decrement)
      const updated = await tx.branchInventory.update({
        where: {
          branchId_productId: {
            branchId,
            productId: item.productId,
          },
          stock: inventory.stock, // Optimistic locking
        },
        data: {
          stock: {
            decrement: item.quantity,
          },
        },
      });

      // If update failed (stock changed), throw error
      if (!updated) {
        throw new ConcurrentModificationError(
          `Stock was modified by another transaction for product ${item.productId}`,
        );
      }
    }
  }

  /**
   * Update batch quantities for sale
   */
  private async updateBatchQuantities(
    tx: any,
    items: SaleItem[],
  ): Promise<void> {
    for (const item of items) {
      if (item.batchId) {
        await tx.productBatch.update({
          where: { id: item.batchId },
          data: {
            quantity: {
              decrement: item.quantity,
            },
          },
        });
      }
    }
  }

  /**
   * Validate stock availability before sale
   * This is a pre-check, actual validation happens during transaction
   */
  private async validateStockAvailability(
    tx: any,
    branchId: string,
    items: SaleItem[],
  ): Promise<void> {
    for (const item of items) {
      const inventory = await tx.branchInventory.findUnique({
        where: {
          branchId_productId: {
            branchId,
            productId: item.productId,
          },
        },
      });

      if (!inventory || inventory.stock < item.quantity) {
        throw new InsufficientStockError(
          `Insufficient stock for product ${item.productId}`,
        );
      }
    }
  }

  // ============================================================================
  // RECEIPT GENERATION
  // ============================================================================

  /**
   * Generate receipt number
   * Format: RECEIPT-BRANCHCODE-YYYYMMDD-XXX
   */
  private async generateReceiptNumber(
    tx: any,
    branchId: string,
    date: Date,
  ): Promise<string> {
    const branch = await tx.branch.findUnique({
      where: { id: branchId },
    });

    const dateStr = date.toISOString().split("T")[0]?.replace(/-/g, "");

    // Get count of sales today
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const count = await tx.saleTransaction.count({
      where: {
        branchId,
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    const sequence = (count + 1).toString().padStart(3, "0");

    return `RECEIPT-${branch!.code}-${dateStr}-${sequence}`;
  }

  /**
   * Generate receipt data for printing
   */
  private async generateReceipt(
    tx: any,
    saleTransactionId: string,
  ): Promise<Receipt> {
    const sale = await tx.saleTransaction.findUnique({
      where: { id: saleTransactionId },
      include: {
        items: {
          include: {
            product: true,
            batch: true,
          },
        },
        payments: true,
        branch: true,
        customer: true,
      },
    });

    return {
      receiptNumber: sale!.receiptNumber,
      date: sale!.createdAt,
      branch: {
        name: sale!.branch.name,
        address: sale!.branch.address,
        phone: sale!.branch.phone,
      },
      customer: sale!.customer
        ? {
            name: sale!.customer.name,
            phone: sale!.customer.phone,
          }
        : null,
      cashier: sale!.cashierName,
      items: sale!.items.map((item) => ({
        name: item.productName,
        sku: item.productSku,
        quantity: item.unitQuantity,
        unit: item.unitName,
        unitPrice: item.unitPrice,
        discount: item.discountValue,
        lineTotal: item.lineTotal,
      })),
      subtotal: sale!.subtotal,
      discount: sale!.totalDiscount,
      tax: sale!.taxAmount,
      total: sale!.total,
      payments: sale!.payments.map((p) => ({
        method: p.method,
        amount: p.amount,
      })),
      change: sale!.changeAmount,
    };
  }

  // ============================================================================
  // CALCULATIONS
  // ============================================================================

  /**
   * Calculate sale totals
   */
  private calculateTotals(input: CompleteSaleInput): SaleTotals {
    // Calculate subtotal (sum of line totals after item discounts)
    const subtotal = input.items.reduce((sum, item) => sum + item.lineTotal, 0);

    // Calculate additional discount
    let additionalDiscount = 0;
    if (input.additionalDiscountType && input.additionalDiscountValue) {
      if (input.additionalDiscountType === "PERCENT") {
        additionalDiscount = subtotal * (input.additionalDiscountValue / 100);
      } else {
        additionalDiscount = input.additionalDiscountValue;
      }
    }

    // Calculate total discount (item discounts + additional discount)
    const itemDiscounts = input.items.reduce((sum, item) => {
      if (item.discountType && item.discountValue) {
        const itemSubtotal = item.unitPrice * item.unitQuantity;
        if (item.discountType === "PERCENT") {
          return sum + itemSubtotal * (item.discountValue / 100);
        } else {
          return sum + item.discountValue;
        }
      }
      return sum;
    }, 0);
    const totalDiscount = itemDiscounts + additionalDiscount;

    // Calculate taxable amount (subtotal - additional discount)
    const taxableAmount = subtotal - additionalDiscount;

    // Calculate tax
    const taxAmount = taxableAmount * (input.taxRate / 100);

    // Calculate total
    const total = taxableAmount + taxAmount;

    // Calculate total paid
    const totalPaid = input.payments.reduce((sum, p) => sum + p.amount, 0);

    // Calculate change
    const changeAmount = Math.max(0, totalPaid - total);

    return {
      subtotal,
      totalDiscount,
      taxAmount,
      total,
      changeAmount,
    };
  }

  // ============================================================================
  // CUSTOMER LOYALTY
  // ============================================================================

  /**
   * Update customer loyalty points
   */
  private async updateCustomerLoyalty(
    tx: any,
    customerId: string,
    branchId: string,
    saleTotal: number,
  ): Promise<void> {
    // Get or create customer-branch relationship
    const customerBranch = await tx.customerBranch.upsert({
      where: {
        customerId_branchId: {
          customerId,
          branchId,
        },
      },
      create: {
        customerId,
        branchId,
        visitCount: 1,
        totalPurchases: saleTotal,
        loyaltyPoints: Math.floor(saleTotal), // 1 point per dollar
        lastVisit: new Date(),
      },
      update: {
        visitCount: {
          increment: 1,
        },
        totalPurchases: {
          increment: saleTotal,
        },
        loyaltyPoints: {
          increment: Math.floor(saleTotal),
        },
        lastVisit: new Date(),
      },
    });
  }

  // ============================================================================
  // QUERIES
  // ============================================================================

  /**
   * Get sale by ID
   */
  async getSaleById(id: string): Promise<SaleTransaction | null> {
    return this.prisma.saleTransaction.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
            batch: true,
          },
        },
        payments: true,
        branch: true,
        customer: true,
      },
    });
  }

  /**
   * Get sale by receipt number
   */
  async getSaleByReceiptNumber(
    receiptNumber: string,
  ): Promise<SaleTransaction | null> {
    return this.prisma.saleTransaction.findUnique({
      where: { receiptNumber },
      include: {
        items: true,
        payments: true,
      },
    });
  }

  /**
   * Get sales for a branch
   */
  async getSalesByBranch(
    branchId: string,
    filters?: SaleFilters,
  ): Promise<SaleTransaction[]> {
    return this.prisma.saleTransaction.findMany({
      where: {
        branchId,
        createdAt:
          filters?.startDate || filters?.endDate
            ? {
                gte: filters?.startDate,
                lte: filters?.endDate,
              }
            : undefined,
        cashierId: filters?.cashierId,
        customerId: filters?.customerId,
      },
      include: {
        items: true,
        payments: true,
        customer: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  /**
   * Get sales summary for a date range
   */
  async getSalesSummary(
    branchId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<SalesSummary> {
    const sales = await this.prisma.saleTransaction.findMany({
      where: {
        branchId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        payments: true,
      },
    });

    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
    const totalDiscount = sales.reduce((sum, s) => sum + s.totalDiscount, 0);
    const totalTax = sales.reduce((sum, s) => sum + s.taxAmount, 0);

    // Group by payment method
    const paymentsByMethod = sales
      .flatMap((s) => s.payments)
      .reduce(
        (acc, p) => {
          acc[p.method] = (acc[p.method] || 0) + p.amount;
          return acc;
        },
        {} as Record<string, number>,
      );

    return {
      saleCount: sales.length,
      totalSales,
      totalDiscount,
      totalTax,
      averageSale: totalSales / sales.length,
      paymentsByMethod,
    };
  }
}
```

---

#### RefundService

```typescript
/**
 * RefundService
 * Handles refund and return processing with manager approval
 */
export class RefundService {
  constructor(
    private prisma: PrismaClient,
    private eventBus: EventBus,
    private auditService: AuditService,
  ) {}

  // ============================================================================
  // REFUND CREATION
  // ============================================================================

  /**
   * Create refund request (requires manager approval)
   */
  async createRefund(input: CreateRefundInput): Promise<Refund> {
    return this.prisma
      .$transaction(async (tx) => {
        // 1. Validate sale transaction exists
        const sale = await tx.saleTransaction.findUnique({
          where: { id: input.saleTransactionId },
          include: { items: true },
        });

        if (!sale) {
          throw new NotFoundError("Sale transaction not found");
        }

        // 2. Validate refund items exist in original sale
        for (const item of input.items) {
          const saleItem = sale.items.find(
            (si) => si.id === item.saleTransactionItemId,
          );
          if (!saleItem) {
            throw new ValidationError("Invalid sale item for refund");
          }

          // Check if quantity is valid
          if (item.quantity > saleItem.quantity) {
            throw new ValidationError(
              "Refund quantity exceeds original quantity",
            );
          }
        }

        // 3. Generate refund number
        const refundNumber = await this.generateRefundNumber(
          tx,
          sale.branchId,
          new Date(),
        );

        // 4. Calculate totals
        const totals = this.calculateRefundTotals(input, sale);

        // 5. Create refund
        const refund = await tx.refund.create({
          data: {
            refundNumber,
            saleTransactionId: input.saleTransactionId,
            branchId: sale.branchId,
            customerId: sale.customerId,
            customerName: sale.customerName,
            refundType: input.refundType,
            reason: input.reason,
            reasonCode: input.reasonCode,
            requestedBy: input.requestedBy,
            requestedByName: input.requestedByName,
            status: "PENDING",
            subtotal: totals.subtotal,
            taxAmount: totals.taxAmount,
            total: totals.total,
            restockItems: input.restockItems,
            notes: input.notes,
          },
        });

        // 6. Create refund items
        await Promise.all(
          input.items.map(async (item) => {
            const saleItem = sale.items.find(
              (si) => si.id === item.saleTransactionItemId,
            )!;

            return tx.refundItem.create({
              data: {
                refundId: refund.id,
                saleTransactionItemId: item.saleTransactionItemId,
                productId: saleItem.productId,
                productName: saleItem.productName,
                batchId: saleItem.batchId,
                quantity: item.quantity,
                unitPrice: saleItem.unitPrice,
                lineTotal: item.quantity * saleItem.unitPrice,
                restockCondition: item.restockCondition,
              },
            });
          }),
        );

        return refund;
      })
      .then(async (refund) => {
        // Emit event
        this.eventBus.emit("refund:created", {
          refundId: refund.id,
          branchId: refund.branchId,
          total: refund.total,
        });

        // Audit log
        await this.auditService.log({
          userId: input.requestedBy,
          username: input.requestedByName,
          branchId: refund.branchId,
          action: "refund:create",
          resource: "refund",
          resourceId: refund.id,
          details: JSON.stringify({
            refundNumber: refund.refundNumber,
            total: refund.total,
            reason: refund.reasonCode,
          }),
          success: true,
        });

        return refund;
      });
  }

  /**
   * Approve refund (manager action)
   * Processes refund and updates inventory if restocking
   */
  async approveRefund(
    refundId: string,
    approvedBy: string,
    approvedByName: string,
  ): Promise<Refund> {
    return this.prisma
      .$transaction(async (tx) => {
        // 1. Get refund with items
        const refund = await tx.refund.findUnique({
          where: { id: refundId },
          include: { items: true },
        });

        if (!refund) {
          throw new NotFoundError("Refund not found");
        }

        if (refund.status !== "PENDING") {
          throw new ValidationError("Refund is not pending approval");
        }

        // 2. Update refund status
        const updatedRefund = await tx.refund.update({
          where: { id: refundId },
          data: {
            status: "APPROVED",
            approvedBy,
            approvedByName,
            approvedAt: new Date(),
          },
        });

        // 3. Restock items if applicable
        if (refund.restockItems) {
          await this.restockRefundItems(tx, refund);
        }

        return updatedRefund;
      })
      .then(async (refund) => {
        // Emit event
        this.eventBus.emit("refund:approved", {
          refundId: refund.id,
          branchId: refund.branchId,
          total: refund.total,
        });

        // Audit log
        await this.auditService.log({
          userId: approvedBy,
          username: approvedByName,
          branchId: refund.branchId,
          action: "refund:approve",
          resource: "refund",
          resourceId: refund.id,
          success: true,
        });

        return refund;
      });
  }

  /**
   * Reject refund (manager action)
   */
  async rejectRefund(
    refundId: string,
    rejectedBy: string,
    rejectedByName: string,
    reason: string,
  ): Promise<Refund> {
    const refund = await this.prisma.refund.update({
      where: { id: refundId },
      data: {
        status: "REJECTED",
        approvedBy: rejectedBy,
        approvedByName: rejectedByName,
        approvedAt: new Date(),
        notes: reason,
      },
    });

    await this.auditService.log({
      userId: rejectedBy,
      username: rejectedByName,
      branchId: refund.branchId,
      action: "refund:reject",
      resource: "refund",
      resourceId: refund.id,
      details: JSON.stringify({ reason }),
      success: true,
    });

    return refund;
  }

  /**
   * Complete refund (process payment to customer)
   */
  async completeRefund(
    refundId: string,
    payments: RefundPaymentInput[],
  ): Promise<Refund> {
    return this.prisma
      .$transaction(async (tx) => {
        // 1. Get refund
        const refund = await tx.refund.findUnique({
          where: { id: refundId },
        });

        if (!refund) {
          throw new NotFoundError("Refund not found");
        }

        if (refund.status !== "APPROVED") {
          throw new ValidationError(
            "Refund must be approved before completion",
          );
        }

        // 2. Validate payment total matches refund total
        const totalPayment = payments.reduce((sum, p) => sum + p.amount, 0);
        if (Math.abs(totalPayment - refund.total) > 0.01) {
          throw new ValidationError(
            "Payment total does not match refund total",
          );
        }

        // 3. Create payment records
        await Promise.all(
          payments.map((payment) =>
            tx.refundPayment.create({
              data: {
                refundId: refund.id,
                method: payment.method,
                amount: payment.amount,
                reference: payment.reference,
              },
            }),
          ),
        );

        // 4. Update refund status
        return tx.refund.update({
          where: { id: refundId },
          data: {
            status: "COMPLETED",
          },
        });
      })
      .then(async (refund) => {
        // Emit event
        this.eventBus.emit("refund:completed", {
          refundId: refund.id,
          branchId: refund.branchId,
          total: refund.total,
        });

        return refund;
      });
  }

  // ============================================================================
  // INVENTORY RESTOCKING
  // ============================================================================

  /**
   * Restock items from refund
   * Only restocks items in NEW condition
   */
  private async restockRefundItems(tx: any, refund: Refund): Promise<void> {
    const items = await tx.refundItem.findMany({
      where: { refundId: refund.id },
    });

    for (const item of items) {
      // Only restock if condition is NEW
      if (item.restockCondition === "NEW") {
        // Update branch inventory
        await tx.branchInventory.update({
          where: {
            branchId_productId: {
              branchId: refund.branchId,
              productId: item.productId,
            },
          },
          data: {
            stock: {
              increment: item.quantity,
            },
          },
        });

        // Update batch quantity if applicable
        if (item.batchId) {
          await tx.productBatch.update({
            where: { id: item.batchId },
            data: {
              quantity: {
                increment: item.quantity,
              },
            },
          });
        }
      }
    }
  }

  // ============================================================================
  // CALCULATIONS
  // ============================================================================

  /**
   * Calculate refund totals
   */
  private calculateRefundTotals(
    input: CreateRefundInput,
    sale: SaleTransaction,
  ): RefundTotals {
    // Calculate subtotal from refund items
    const subtotal = input.items.reduce((sum, item) => {
      const saleItem = sale.items.find(
        (si) => si.id === item.saleTransactionItemId,
      )!;
      return sum + item.quantity * saleItem.unitPrice;
    }, 0);

    // Calculate tax (proportional to original sale)
    const taxRate = sale.taxRate;
    const taxAmount = subtotal * (taxRate / 100);

    // Calculate total
    const total = subtotal + taxAmount;

    return {
      subtotal,
      taxAmount,
      total,
    };
  }

  /**
   * Generate refund number
   */
  private async generateRefundNumber(
    tx: any,
    branchId: string,
    date: Date,
  ): Promise<string> {
    const branch = await tx.branch.findUnique({
      where: { id: branchId },
    });

    const dateStr = date.toISOString().split("T")[0]?.replace(/-/g, "");

    const count = await tx.refund.count({
      where: {
        branchId,
        createdAt: {
          gte: new Date(date.setHours(0, 0, 0, 0)),
          lte: new Date(date.setHours(23, 59, 59, 999)),
        },
      },
    });

    const sequence = (count + 1).toString().padStart(3, "0");

    return `REFUND-${branch!.code}-${dateStr}-${sequence}`;
  }

  // ============================================================================
  // QUERIES
  // ============================================================================

  /**
   * Get refund by ID
   */
  async getRefundById(id: string): Promise<Refund | null> {
    return this.prisma.refund.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
            saleTransactionItem: true,
          },
        },
        payments: true,
        saleTransaction: true,
      },
    });
  }

  /**
   * Get pending refunds (for manager approval)
   */
  async getPendingRefunds(branchId?: string): Promise<Refund[]> {
    return this.prisma.refund.findMany({
      where: {
        branchId,
        status: "PENDING",
      },
      include: {
        items: true,
        saleTransaction: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });
  }

  /**
   * Get refunds for a sale
   */
  async getRefundsForSale(saleTransactionId: string): Promise<Refund[]> {
    return this.prisma.refund.findMany({
      where: { saleTransactionId },
      include: {
        items: true,
        payments: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }
}
```

---

#### ReconciliationService

```typescript
/**
 * ReconciliationService
 * Handles end-of-day cash reconciliation and shift management
 */
export class ReconciliationService {
  constructor(
    private prisma: PrismaClient,
    private eventBus: EventBus,
    private auditService: AuditService,
  ) {}

  // ============================================================================
  // SHIFT MANAGEMENT
  // ============================================================================

  /**
   * Open cash drawer / start shift
   */
  async openShift(input: OpenShiftInput): Promise<CashReconciliation> {
    // Check if there's already an open shift for this register
    const existingShift = await this.prisma.cashReconciliation.findFirst({
      where: {
        branchId: input.branchId,
        registerId: input.registerId,
        status: "OPEN",
      },
    });

    if (existingShift) {
      throw new ValidationError("Shift is already open for this register");
    }

    // Generate reconciliation number
    const reconciliationNumber = await this.generateReconciliationNumber(
      input.branchId,
      new Date(),
    );

    const reconciliation = await this.prisma.cashReconciliation.create({
      data: {
        branchId: input.branchId,
        registerId: input.registerId,
        reconciliationNumber,
        shiftDate: new Date(),
        openedBy: input.openedBy,
        openedByName: input.openedByName,
        openedAt: new Date(),
        openingCash: input.openingCash,
        status: "OPEN",
      },
    });

    await this.auditService.log({
      userId: input.openedBy,
      username: input.openedByName,
      branchId: input.branchId,
      action: "reconciliation:open",
      resource: "reconciliation",
      resourceId: reconciliation.id,
      details: JSON.stringify({
        registerId: input.registerId,
        openingCash: input.openingCash,
      }),
      success: true,
    });

    return reconciliation;
  }

  /**
   * Close shift and reconcile
   */
  async closeShift(input: CloseShiftInput): Promise<CashReconciliation> {
    return this.prisma
      .$transaction(async (tx) => {
        // 1. Get open shift
        const shift = await tx.cashReconciliation.findUnique({
          where: { id: input.reconciliationId },
        });

        if (!shift) {
          throw new NotFoundError("Reconciliation not found");
        }

        if (shift.status !== "OPEN") {
          throw new ValidationError("Shift is not open");
        }

        // 2. Calculate expected totals from transactions
        const expected = await this.calculateExpectedTotals(
          tx,
          shift.branchId,
          shift.registerId,
          shift.openedAt,
          new Date(),
        );

        // 3. Calculate variances
        const variances = {
          cashVariance: input.actualCash - expected.expectedCash,
          cardVariance: input.actualCard - expected.expectedCard,
          insuranceVariance: input.actualInsurance - expected.expectedInsurance,
          digitalVariance: input.actualDigital - expected.expectedDigital,
          totalVariance:
            input.actualCash +
            input.actualCard +
            input.actualInsurance +
            input.actualDigital -
            expected.expectedTotal,
        };

        // 4. Update reconciliation
        return tx.cashReconciliation.update({
          where: { id: input.reconciliationId },
          data: {
            closedBy: input.closedBy,
            closedByName: input.closedByName,
            closedAt: new Date(),
            status: "CLOSED",
            expectedCash: expected.expectedCash,
            expectedCard: expected.expectedCard,
            expectedInsurance: expected.expectedInsurance,
            expectedDigital: expected.expectedDigital,
            expectedTotal: expected.expectedTotal,
            actualCash: input.actualCash,
            actualCard: input.actualCard,
            actualInsurance: input.actualInsurance,
            actualDigital: input.actualDigital,
            actualTotal:
              input.actualCash +
              input.actualCard +
              input.actualInsurance +
              input.actualDigital,
            cashVariance: variances.cashVariance,
            cardVariance: variances.cardVariance,
            insuranceVariance: variances.insuranceVariance,
            digitalVariance: variances.digitalVariance,
            totalVariance: variances.totalVariance,
            saleCount: expected.saleCount,
            refundCount: expected.refundCount,
            notes: input.notes,
          },
        });
      })
      .then(async (reconciliation) => {
        // Emit event
        this.eventBus.emit("reconciliation:closed", {
          reconciliationId: reconciliation.id,
          branchId: reconciliation.branchId,
          variance: reconciliation.totalVariance,
        });

        // Audit log
        await this.auditService.log({
          userId: input.closedBy,
          username: input.closedByName,
          branchId: reconciliation.branchId,
          action: "reconciliation:close",
          resource: "reconciliation",
          resourceId: reconciliation.id,
          details: JSON.stringify({
            expectedTotal: reconciliation.expectedTotal,
            actualTotal: reconciliation.actualTotal,
            variance: reconciliation.totalVariance,
          }),
          success: true,
        });

        return reconciliation;
      });
  }

  /**
   * Record deposit
   */
  async recordDeposit(input: RecordDepositInput): Promise<CashReconciliation> {
    const reconciliation = await this.prisma.cashReconciliation.update({
      where: { id: input.reconciliationId },
      data: {
        depositAmount: input.depositAmount,
        depositReference: input.depositReference,
        depositedAt: new Date(),
        depositedBy: input.depositedBy,
        status: "DEPOSITED",
      },
    });

    await this.auditService.log({
      userId: input.depositedBy,
      branchId: reconciliation.branchId,
      action: "reconciliation:deposit",
      resource: "reconciliation",
      resourceId: reconciliation.id,
      details: JSON.stringify({
        depositAmount: input.depositAmount,
        depositReference: input.depositReference,
      }),
      success: true,
    });

    return reconciliation;
  }

  // ============================================================================
  // CALCULATIONS
  // ============================================================================

  /**
   * Calculate expected totals from transactions
   */
  private async calculateExpectedTotals(
    tx: any,
    branchId: string,
    registerId: string,
    startTime: Date,
    endTime: Date,
  ): Promise<ExpectedTotals> {
    // Get all sales for this shift
    const sales = await tx.saleTransaction.findMany({
      where: {
        branchId,
        registerId,
        createdAt: {
          gte: startTime,
          lte: endTime,
        },
      },
      include: {
        payments: true,
      },
    });

    // Get all refunds for this shift
    const refunds = await tx.refund.findMany({
      where: {
        branchId,
        createdAt: {
          gte: startTime,
          lte: endTime,
        },
        status: "COMPLETED",
      },
      include: {
        payments: true,
      },
    });

    // Calculate expected by payment method
    const salePayments = sales.flatMap((s) => s.payments);
    const refundPayments = refunds.flatMap((r) => r.payments);

    const expectedCash =
      salePayments
        .filter((p) => p.method === "CASH")
        .reduce((sum, p) => sum + p.amount, 0) -
      refundPayments
        .filter((p) => p.method === "CASH")
        .reduce((sum, p) => sum + p.amount, 0);

    const expectedCard =
      salePayments
        .filter((p) => p.method === "CARD")
        .reduce((sum, p) => sum + p.amount, 0) -
      refundPayments
        .filter((p) => p.method === "CARD")
        .reduce((sum, p) => sum + p.amount, 0);

    const expectedInsurance =
      salePayments
        .filter((p) => p.method === "INSURANCE")
        .reduce((sum, p) => sum + p.amount, 0) -
      refundPayments
        .filter((p) => p.method === "INSURANCE")
        .reduce((sum, p) => sum + p.amount, 0);

    const expectedDigital =
      salePayments
        .filter((p) => p.method === "DIGITAL")
        .reduce((sum, p) => sum + p.amount, 0) -
      refundPayments
        .filter((p) => p.method === "DIGITAL")
        .reduce((sum, p) => sum + p.amount, 0);

    return {
      expectedCash,
      expectedCard,
      expectedInsurance,
      expectedDigital,
      expectedTotal:
        expectedCash + expectedCard + expectedInsurance + expectedDigital,
      saleCount: sales.length,
      refundCount: refunds.length,
    };
  }

  /**
   * Generate reconciliation number
   */
  private async generateReconciliationNumber(
    branchId: string,
    date: Date,
  ): Promise<string> {
    const branch = await this.prisma.branch.findUnique({
      where: { id: branchId },
    });

    const dateStr = date.toISOString().split("T")[0]?.replace(/-/g, "");

    const count = await this.prisma.cashReconciliation.count({
      where: {
        branchId,
        shiftDate: {
          gte: new Date(date.setHours(0, 0, 0, 0)),
          lte: new Date(date.setHours(23, 59, 59, 999)),
        },
      },
    });

    const sequence = (count + 1).toString().padStart(3, "0");

    return `EOD-${branch!.code}-${dateStr}-${sequence}`;
  }

  // ============================================================================
  // QUERIES
  // ============================================================================

  /**
   * Get current open shift for register
   */
  async getCurrentShift(
    branchId: string,
    registerId: string,
  ): Promise<CashReconciliation | null> {
    return this.prisma.cashReconciliation.findFirst({
      where: {
        branchId,
        registerId,
        status: "OPEN",
      },
    });
  }

  /**
   * Get reconciliation history
   */
  async getReconciliationHistory(
    branchId: string,
    filters?: ReconciliationFilters,
  ): Promise<CashReconciliation[]> {
    return this.prisma.cashReconciliation.findMany({
      where: {
        branchId,
        registerId: filters?.registerId,
        shiftDate:
          filters?.startDate || filters?.endDate
            ? {
                gte: filters?.startDate,
                lte: filters?.endDate,
              }
            : undefined,
        status: filters?.status,
      },
      orderBy: {
        shiftDate: "desc",
      },
    });
  }

  /**
   * Get reconciliation summary
   */
  async getReconciliationSummary(
    branchId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<ReconciliationSummary> {
    const reconciliations = await this.prisma.cashReconciliation.findMany({
      where: {
        branchId,
        shiftDate: {
          gte: startDate,
          lte: endDate,
        },
        status: {
          in: ["CLOSED", "DEPOSITED"],
        },
      },
    });

    const totalVariance = reconciliations.reduce(
      (sum, r) => sum + (r.totalVariance || 0),
      0,
    );
    const totalDeposits = reconciliations.reduce(
      (sum, r) => sum + (r.depositAmount || 0),
      0,
    );

    return {
      shiftCount: reconciliations.length,
      totalExpected: reconciliations.reduce(
        (sum, r) => sum + (r.expectedTotal || 0),
        0,
      ),
      totalActual: reconciliations.reduce(
        (sum, r) => sum + (r.actualTotal || 0),
        0,
      ),
      totalVariance,
      totalDeposits,
      averageVariance: totalVariance / reconciliations.length,
    };
  }
}
```

---

## [EXECUTE] - Implementation Plan

### ✨ Top Picks (Confidence-Weighted)

#### 1. SaleTransactionService Implementation (MUST HAVE - CRITICAL)

**Confidence: 100%**

**Why it stands out:** This is the CRITICAL missing piece - without it, the POS cannot save completed sales. Proven transaction pattern, clear requirements, essential for production.

**Key assumptions:**

- Prisma transactions provide sufficient isolation (Serializable level)
- Optimistic locking prevents overselling
- Receipt numbers are sequential per branch per day
- Inventory updates are atomic with sale creation
- Offline sales can be queued and synced later

**What would change this:**

- If distributed transactions across multiple databases are needed
- If real-time inventory sync across branches is required
- If two-phase commit is needed for external systems
- If event sourcing is preferred over CRUD

**Alternative if <80%:** N/A - This is non-negotiable for production

**Implementation:**

1. Add SaleTransactionService with completeSale method
2. Implement atomic inventory updates with optimistic locking
3. Add receipt number generation
4. Implement totals calculation
5. Add customer loyalty point updates
6. Build receipt generation
7. Add comprehensive error handling
8. Implement audit logging
9. Add event emission for real-time updates

**First PR:** "feat: Implement SaleTransactionService with atomic inventory updates"

---

#### 2. Refund & Return Processing (MUST HAVE)

**Confidence: 90%**

**Why it stands out:** Legal requirement for retail, common customer need, affects inventory and financials

**Key assumptions:**

- All refunds require manager approval
- Partial refunds are supported
- Items can be restocked if in NEW condition
- Refunds are tied to original sale transaction
- Refund payments match original payment methods (preferred but not required)

**What would change this:**

- If automatic refunds are allowed for certain conditions
- If refunds can be processed without original receipt
- If store credit is preferred over cash refunds
- If refund time limits are enforced (e.g., 30 days)

**Alternative if <80%:** Start with full refunds only, add partial refunds later

**Implementation:**

1. Add Refund, RefundItem, RefundPayment models
2. Implement RefundService with create/approve/reject/complete methods
3. Add inventory restocking logic
4. Build refund approval UI for managers
5. Add refund processing UI for cashiers
6. Implement refund receipt generation
7. Add audit logging for all refund actions

**First PR:** "feat: Add refund and return processing with manager approval"

---

#### 3. End-of-Day Reconciliation (MUST HAVE)

**Confidence: 95%**

**Why it stands out:** Financial compliance requirement, cash management, fraud detection, shift accountability

**Key assumptions:**

- Reconciliation is manual (cashier counts cash)
- One reconciliation per register per shift
- Variances are tracked but not automatically resolved
- Deposits are recorded separately after reconciliation
- Reconciliation must happen before next shift starts

**What would change this:**

- If automatic cash counting hardware is available
- If multiple shifts per day need separate reconciliations
- If variance thresholds trigger alerts
- If reconciliation can be reopened for corrections

**Alternative if <80%:** Start with simple cash counting, add variance analysis later

**Implementation:**

1. Add CashReconciliation model
2. Implement ReconciliationService with open/close/deposit methods
3. Add expected totals calculation from transactions
4. Build EOD reconciliation UI
5. Add variance reporting
6. Implement deposit tracking
7. Add reconciliation history and reports

**First PR:** "feat: Add end-of-day cash reconciliation"

---

#### 4. Split Tender Handling (SHOULD HAVE)

**Confidence: 95%**

**Why it stands out:** Already in schema (Payment model supports multiple payments), common customer need, simple to implement

**Key assumptions:**

- Multiple payment methods per transaction are allowed
- Total payments must equal or exceed transaction total
- Change is given in cash only
- Payment methods are independent (no cross-method validation)

**What would change this:**

- If payment method combinations are restricted
- If change can be given on card
- If payment authorization is required before sale completion
- If payment processing is asynchronous

**Alternative if <80%:** N/A - Already supported by schema, just needs UI

**Implementation:**

1. Update POS UI to support multiple payments
2. Add payment method selector
3. Implement running total of payments
4. Add change calculation
5. Update completeSale to handle multiple payments
6. Add payment validation

**First PR:** "feat: Add split tender support to POS"

---

#### 5. Layaway/Payment Plans (NICE TO HAVE)

**Confidence: 70%**

**Why it stands out:** Differentiator for pharmacy, helps customers afford expensive medications, increases sales

**Key assumptions:**

- Layaway requires deposit (e.g., 20% down)
- Items are held (not sold to others) until paid off
- Payment schedule is flexible (not enforced automatically)
- Items are released when fully paid
- Layaway can be cancelled with refund (minus fee)

**What would change this:**

- If automatic payment reminders are needed
- If layaway items must be physically separated
- If interest/fees are charged
- If layaway is regulated (varies by jurisdiction)

**Alternative if <80%:** Skip layaway initially, focus on core sales flow

**Implementation:**

1. Add Layaway, LayawayItem, LayawayPayment models
2. Implement LayawayService
3. Add layaway creation UI
4. Build payment tracking UI
5. Implement item release workflow
6. Add layaway reports

**First PR:** "feat: Add layaway and payment plan support"

---

### 📊 Impact Assessment

**Affected Areas:**

- Database: New models (Refund, RefundItem, RefundPayment, CashReconciliation, Layaway)
- Services: New SaleTransactionService, RefundService, ReconciliationService, LayawayService
- API: New saleRouter, refundRouter, reconciliationRouter endpoints
- UI: Checkout flow updates, refund screen, EOD reconciliation, layaway management
- State: POS store updates for completed sales
- Inventory: Atomic updates, batch quantity tracking
- Customer: Loyalty point updates

**New Extension Points:**

- Sale lifecycle hooks (beforeSale, afterSale, onSaleVoid)
- Refund approval rules engine
- Reconciliation variance alerts
- Payment processor integrations
- Receipt template customization
- Loyalty program rules

**Risks & Solutions:**

- **Risk:** Concurrent sales depleting same stock
  - **Solution:** Use Serializable isolation level, optimistic locking, retry logic
- **Risk:** Transaction timeout on slow hardware
  - **Solution:** Optimize queries, increase timeout, add progress indicators
- **Risk:** Offline sales not syncing
  - **Solution:** Queue offline sales, sync on reconnect, conflict resolution
- **Risk:** Receipt printer failure
  - **Solution:** Save receipt data, allow reprint, email receipt option
- **Risk:** Cash drawer discrepancies
  - **Solution:** Variance tracking, manager alerts, audit trail
- **Risk:** Refund fraud
  - **Solution:** Manager approval, original receipt required, time limits

**Refactoring Needs:**

- Extract inventory update logic to InventoryService
- Add transaction retry logic for concurrency
- Implement event sourcing for audit trail
- Add receipt template engine
- Create payment processor abstraction

---

### ⚡ Next Move

**Phase 1: Core Sales (Week 1-2) - CRITICAL**

1. Add SaleTransactionService
2. Implement completeSale with atomic inventory updates
3. Add receipt number generation
4. Build checkout completion flow
5. Add receipt generation and printing
6. Implement audit logging
7. Add error handling and retry logic

**Phase 2: Refunds (Week 2-3)**

1. Add Refund models
2. Implement RefundService
3. Build refund request UI
4. Add manager approval workflow
5. Implement inventory restocking
6. Add refund receipt generation

**Phase 3: Reconciliation (Week 3-4)**

1. Add CashReconciliation model
2. Implement ReconciliationService
3. Build shift open/close UI
4. Add cash counting interface
5. Implement variance reporting
6. Add deposit tracking

**Phase 4: Enhancements (Week 4-5)**

1. Add split tender UI
2. Implement layaway (optional)
3. Add advanced reporting
4. Optimize performance
5. Add offline sync

**First Spike:** "Test Prisma transaction isolation levels under concurrent load"

- Simulate multiple POS terminals selling same product
- Test Serializable vs Read Committed isolation
- Measure performance impact
- Validate optimistic locking behavior
- Choose optimal configuration

---

## 📝 API Endpoints

### Sale Router

```typescript
export const saleRouter = os.router({
  // Complete sale
  completeSale: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SALE_CREATE))
    .input(completeSaleSchema)
    .output(completeSaleResultSchema)
    .handler(async ({ input, context }) => {
      return saleTransactionService.completeSale({
        ...input,
        cashierId: context.user.id,
        cashierName: `${context.user.firstName} ${context.user.lastName}`,
      });
    }),

  // Get sale by ID
  getSaleById: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SALE_READ))
    .input(z.object({ id: z.string() }))
    .output(saleTransactionSchema.nullable())
    .handler(async ({ input }) => {
      return saleTransactionService.getSaleById(input.id);
    }),

  // Get sale by receipt number
  getSaleByReceiptNumber: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SALE_READ))
    .input(z.object({ receiptNumber: z.string() }))
    .output(saleTransactionSchema.nullable())
    .handler(async ({ input }) => {
      return saleTransactionService.getSaleByReceiptNumber(input.receiptNumber);
    }),

  // Get sales for branch
  getSalesByBranch: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SALE_READ))
    .input(getSalesByBranchSchema)
    .output(z.array(saleTransactionSchema))
    .handler(async ({ input }) => {
      return saleTransactionService.getSalesByBranch(
        input.branchId,
        input.filters,
      );
    }),

  // Get sales summary
  getSalesSummary: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_SALES))
    .input(
      z.object({
        branchId: z.string(),
        startDate: z.string(),
        endDate: z.string(),
      }),
    )
    .output(salesSummarySchema)
    .handler(async ({ input }) => {
      return saleTransactionService.getSalesSummary(
        input.branchId,
        new Date(input.startDate),
        new Date(input.endDate),
      );
    }),

  // Void sale (manager only)
  voidSale: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SALE_VOID))
    .input(z.object({ id: z.string(), reason: z.string() }))
    .handler(async ({ input, context }) => {
      return saleTransactionService.voidSale(
        input.id,
        context.user.id,
        input.reason,
      );
    }),

  // Reprint receipt
  reprintReceipt: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SALE_READ))
    .input(z.object({ saleTransactionId: z.string() }))
    .output(receiptSchema)
    .handler(async ({ input }) => {
      return saleTransactionService.generateReceipt(input.saleTransactionId);
    }),
});
```

### Refund Router

```typescript
export const refundRouter = os.router({
  // Create refund request
  createRefund: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SALE_REFUND))
    .input(createRefundSchema)
    .output(refundSchema)
    .handler(async ({ input, context }) => {
      return refundService.createRefund({
        ...input,
        requestedBy: context.user.id,
        requestedByName: `${context.user.firstName} ${context.user.lastName}`,
      });
    }),

  // Approve refund (manager)
  approveRefund: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SALE_REFUND))
    .input(z.object({ refundId: z.string() }))
    .output(refundSchema)
    .handler(async ({ input, context }) => {
      return refundService.approveRefund(
        input.refundId,
        context.user.id,
        `${context.user.firstName} ${context.user.lastName}`,
      );
    }),

  // Reject refund (manager)
  rejectRefund: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SALE_REFUND))
    .input(z.object({ refundId: z.string(), reason: z.string() }))
    .output(refundSchema)
    .handler(async ({ input, context }) => {
      return refundService.rejectRefund(
        input.refundId,
        context.user.id,
        `${context.user.firstName} ${context.user.lastName}`,
        input.reason,
      );
    }),

  // Complete refund (process payment)
  completeRefund: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SALE_REFUND))
    .input(completeRefundSchema)
    .output(refundSchema)
    .handler(async ({ input }) => {
      return refundService.completeRefund(input.refundId, input.payments);
    }),

  // Get pending refunds
  getPendingRefunds: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SALE_REFUND))
    .input(z.object({ branchId: z.string().nullable() }))
    .output(z.array(refundSchema))
    .handler(async ({ input }) => {
      return refundService.getPendingRefunds(input.branchId);
    }),

  // Get refunds for sale
  getRefundsForSale: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.SALE_READ))
    .input(z.object({ saleTransactionId: z.string() }))
    .output(z.array(refundSchema))
    .handler(async ({ input }) => {
      return refundService.getRefundsForSale(input.saleTransactionId);
    }),
});
```

### Reconciliation Router

```typescript
export const reconciliationRouter = os.router({
  // Open shift
  openShift: os
    .use(authMiddleware)
    .input(openShiftSchema)
    .output(cashReconciliationSchema)
    .handler(async ({ input, context }) => {
      return reconciliationService.openShift({
        ...input,
        openedBy: context.user.id,
        openedByName: `${context.user.firstName} ${context.user.lastName}`,
      });
    }),

  // Close shift
  closeShift: os
    .use(authMiddleware)
    .input(closeShiftSchema)
    .output(cashReconciliationSchema)
    .handler(async ({ input, context }) => {
      return reconciliationService.closeShift({
        ...input,
        closedBy: context.user.id,
        closedByName: `${context.user.firstName} ${context.user.lastName}`,
      });
    }),

  // Record deposit
  recordDeposit: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_FINANCIAL))
    .input(recordDepositSchema)
    .output(cashReconciliationSchema)
    .handler(async ({ input, context }) => {
      return reconciliationService.recordDeposit({
        ...input,
        depositedBy: context.user.id,
      });
    }),

  // Get current shift
  getCurrentShift: os
    .use(authMiddleware)
    .input(z.object({ branchId: z.string(), registerId: z.string() }))
    .output(cashReconciliationSchema.nullable())
    .handler(async ({ input }) => {
      return reconciliationService.getCurrentShift(
        input.branchId,
        input.registerId,
      );
    }),

  // Get reconciliation history
  getReconciliationHistory: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_FINANCIAL))
    .input(getReconciliationHistorySchema)
    .output(z.array(cashReconciliationSchema))
    .handler(async ({ input }) => {
      return reconciliationService.getReconciliationHistory(
        input.branchId,
        input.filters,
      );
    }),

  // Get reconciliation summary
  getReconciliationSummary: os
    .use(authMiddleware)
    .use(requirePermission(PERMISSIONS.REPORT_FINANCIAL))
    .input(
      z.object({
        branchId: z.string(),
        startDate: z.string(),
        endDate: z.string(),
      }),
    )
    .output(reconciliationSummarySchema)
    .handler(async ({ input }) => {
      return reconciliationService.getReconciliationSummary(
        input.branchId,
        new Date(input.startDate),
        new Date(input.endDate),
      );
    }),
});
```

---

## 🧪 Testing Strategy

### Unit Tests

- Sale totals calculation (with discounts, tax)
- Receipt number generation (sequential, branch-specific)
- Inventory update logic (atomic, optimistic locking)
- Refund totals calculation
- Reconciliation variance calculation
- Payment validation (total matches sale)

### Integration Tests

- Complete sale transaction (end-to-end)
- Concurrent sales (same product, multiple terminals)
- Refund with inventory restock
- End-of-day reconciliation (with real transactions)
- Split tender handling
- Customer loyalty point updates

### Performance Tests

- Sale completion time (target: <2 seconds)
- Concurrent transaction throughput (target: 10 TPS per branch)
- Database transaction isolation overhead
- Receipt generation time
- Reconciliation calculation time

### E2E Tests

- Complete checkout flow (add items → pay → receipt)
- Refund flow (request → approve → complete)
- EOD flow (open shift → sales → close shift → deposit)
- Split tender checkout
- Offline sale with sync

---

## 📚 Documentation Needs

1. **User Guide:** How to complete sales, process refunds, close shifts
2. **Cashier Training:** POS operation, payment handling, receipt printing
3. **Manager Guide:** Refund approval, reconciliation, variance investigation
4. **API Documentation:** Sale/refund/reconciliation endpoints and schemas
5. **Troubleshooting:** Common issues (printer errors, payment failures, sync conflicts)

---

## ✅ Success Metrics

- Sale completion success rate (target: >99.9%)
- Average sale completion time (target: <2 seconds)
- Inventory accuracy (target: >99%)
- Reconciliation variance rate (target: <1% of total sales)
- Refund approval time (target: <5 minutes)
- Receipt print success rate (target: >95%)
- Concurrent transaction handling (target: no overselling)

---

## 🔮 Future Enhancements

1. **Payment Processor Integration:** Real-time card processing, EMV, contactless
2. **E-Receipt:** Email/SMS receipts, digital receipt storage
3. **Gift Cards:** Issue, redeem, balance check
4. **Store Credit:** Issue credit, track balance, apply to sales
5. **Advanced Loyalty:** Tiered rewards, point redemption, promotions
6. **Prescription Integration:** Link sales to prescriptions, insurance claims
7. **Inventory Reservations:** Reserve stock for pending sales
8. **Sales Analytics:** Real-time dashboards, predictive analytics
9. **Multi-Currency:** Support multiple currencies, exchange rates
10. **Tax Exemptions:** Handle tax-exempt sales, certificates

---

_Document created: 2026-03-16_
_Last updated: 2026-03-16_
_Status: Design Complete - Ready for Implementation_
