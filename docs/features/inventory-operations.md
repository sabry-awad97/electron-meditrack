# Inventory Operations System

## 🧠 Feature Design: Purchase Orders, Stock Adjustments & Cycle Counting

### [UNDERSTAND]

**Framing:** Implement comprehensive inventory management with purchase order lifecycle, stock adjustment workflows, cycle counting, and automated reordering while maintaining immutable audit trail through event sourcing pattern and ensuring data consistency across branches.

**Affected Layers:**

- Database schema (PurchaseOrder, StockAdjustment, CycleCount, InventoryTransaction models)
- Services (PurchaseOrderService, StockAdjustmentService, CycleCountService, ReorderService)
- API routers (purchaseOrderRouter, inventoryRouter, cycleCountRouter)
- Background jobs (automated reordering, cycle count scheduling, PO reminders)
- UI (PO management, receiving, stock adjustment, cycle counting)
- Event sourcing (immutable inventory transaction log)

**Creative Constraint:** Must maintain complete audit trail (who/what/when/why for every inventory change), support multi-branch operations, handle partial PO receiving, prevent negative stock, and work offline-first with eventual consistency.

---

### [ANALYZE]

**Approach:** Technical Lens Matrix + Event Sourcing + Jobs-to-be-Done (inventory manager/receiving clerk/accountant perspectives)

**Assumptions:**

- All inventory changes are logged as immutable transactions
- Purchase orders can be partially received over multiple shipments
- Stock adjustments require reason codes and optional manager approval
- Cycle counting is scheduled (not ad-hoc initially)
- Automated reordering uses simple min/max logic (not ML-based)
- Supplier lead times are manually configured
- Multi-branch POs are supported (central purchasing)

**Dependencies:**

- Requires authentication system (user tracking for audit)
- Depends on BranchInventory for stock levels
- Needs ProductBatch for lot tracking
- Requires audit logging for compliance
- May need supplier management system
- Needs notification system for low stock alerts

---

## [STRATEGIZE] - Implementation Design

### 📊 Database Schema

#### Purchase Order Models

```prisma
/// Supplier/vendor information
model Supplier {
  id              String   @id @default(uuid())
  code            String   @unique
  name            String
  contactPerson   String?
  email           String?
  phone           String?
  address         String?
  city            String?
  state           String?
  country         String?
  postalCode      String?
  taxId           String?
  paymentTerms    String?  // e.g., "Net 30", "COD"
  leadTimeDays    Int      @default(7)
  isActive        Boolean  @default(true)
  notes           String?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  // Relations
  purchaseOrders PurchaseOrder[]
  products       SupplierProduct[]

  @@index([code])
  @@index([isActive])
}

/// Supplier-Product relationship (pricing, lead time)
model SupplierProduct {
  id              String   @id @default(uuid())
  supplierId      String
  productId       String
  supplierSku     String?  // Supplier's SKU for this product
  unitCost        Float
  minimumOrder    Int      @default(1)
  leadTimeDays    Int?     // Override supplier default
  isPreferred     Boolean  @default(false)
  lastOrderDate   DateTime?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  // Relations
  supplier Supplier @relation(fields: [supplierId], references: [id], onDelete: Cascade)
  product  Product  @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@unique([supplierId, productId])
  @@index([supplierId])
  @@index([productId])
  @@index([isPreferred])
}

/// Purchase order
model PurchaseOrder {
  id              String          @id @default(uuid())
  poNumber        String          @unique // PO-BRANCHCODE-YYYYMMDD-XXX
  supplierId      String
  branchId        String          // Destination branch
  status          POStatus        @default(DRAFT)
  orderDate       DateTime        @default(now())
  expectedDate    DateTime?
  receivedDate    DateTime?
  subtotal        Float
  taxAmount       Float
  shippingCost    Float           @default(0)
  total           Float
  notes           String?
  createdBy       String
  createdByName   String
  approvedBy      String?
  approvedByName  String?
  approvedAt      DateTime?
  cancelledBy     String?
  cancelledReason String?
  cancelledAt     DateTime?
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  // Relations
  supplier Supplier           @relation(fields: [supplierId], references: [id])
  branch   Branch             @relation(fields: [branchId], references: [id])
  items    PurchaseOrderItem[]
  receipts POReceipt[]

  @@index([poNumber])
  @@index([supplierId])
  @@index([branchId])
  @@index([status])
  @@index([orderDate])
}

/// Purchase order line item
model PurchaseOrderItem {
  id              String   @id @default(uuid())
  purchaseOrderId String
  productId       String
  quantity        Int      // Quantity ordered (base units)
  unitCost        Float    // Cost per base unit
  lineTotal       Float
  quantityReceived Int     @default(0) // Quantity received so far
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  // Relations
  purchaseOrder PurchaseOrder      @relation(fields: [purchaseOrderId], references: [id], onDelete: Cascade)
  product       Product            @relation(fields: [productId], references: [id])
  receiptItems  POReceiptItem[]

  @@index([purchaseOrderId])
  @@index([productId])
}

/// Purchase order receipt (partial or full)
model POReceipt {
  id              String   @id @default(uuid())
  purchaseOrderId String
  receiptNumber   String   @unique // RECEIPT-PO-XXX-YYY
  receivedBy      String
  receivedByName  String
  receivedDate    DateTime @default(now())
  notes           String?
  createdAt       DateTime @default(now())

  // Relations
  purchaseOrder PurchaseOrder   @relation(fields: [purchaseOrderId], references: [id], onDelete: Cascade)
  items         POReceiptItem[]

  @@index([purchaseOrderId])
  @@index([receiptNumber])
  @@index([receivedDate])
}

/// Receipt line item (what was actually received)
model POReceiptItem {
  id                  String   @id @default(uuid())
  receiptId           String
  purchaseOrderItemId String
  productId           String
  quantityReceived    Int      // Quantity received in this receipt
  batchNumber         String?
  expiryDate          DateTime?
  actualUnitCost      Float?   // Actual cost if different from PO
  createdAt           DateTime @default(now())

  // Relations
  receipt         POReceipt         @relation(fields: [receiptId], references: [id], onDelete: Cascade)
  purchaseOrderItem PurchaseOrderItem @relation(fields: [purchaseOrderItemId], references: [id])
  product         Product           @relation(fields: [productId], references: [id])

  @@index([receiptId])
  @@index([purchaseOrderItemId])
  @@index([productId])
}

/// Purchase order status enum
enum POStatus {
  DRAFT
  PENDING_APPROVAL
  APPROVED
  ORDERED
  PARTIALLY_RECEIVED
  RECEIVED
  CANCELLED
  CLOSED
}
```

---

#### Stock Adjustment Models

```prisma
/// Stock adjustment (manual inventory changes)
model StockAdjustment {
  id              String              @id @default(uuid())
  adjustmentNumber String             @unique // ADJ-BRANCHCODE-YYYYMMDD-XXX
  branchId        String
  type            AdjustmentType
  reason          AdjustmentReason
  reasonDetails   String?
  status          AdjustmentStatus    @default(PENDING)
  createdBy       String
  createdByName   String
  approvedBy      String?
  approvedByName  String?
  approvedAt      DateTime?
  rejectedReason  String?
  notes           String?
  createdAt       DateTime            @default(now())
  updatedAt       DateTime            @updatedAt

  // Relations
  branch Branch                @relation(fields: [branchId], references: [id])
  items  StockAdjustmentItem[]

  @@index([adjustmentNumber])
  @@index([branchId])
  @@index([status])
  @@index([type])
  @@index([createdAt])
}

/// Stock adjustment line item
model StockAdjustmentItem {
  id                String   @id @default(uuid())
  stockAdjustmentId String
  productId         String
  batchId           String?
  quantityChange    Int      // Positive for increase, negative for decrease
  costPerUnit       Float?   // For valuation
  createdAt         DateTime @default(now())

  // Relations
  stockAdjustment StockAdjustment @relation(fields: [stockAdjustmentId], references: [id], onDelete: Cascade)
  product         Product         @relation(fields: [productId], references: [id])
  batch           ProductBatch?   @relation(fields: [batchId], references: [id])

  @@index([stockAdjustmentId])
  @@index([productId])
  @@index([batchId])
}

/// Adjustment type enum
enum AdjustmentType {
  INCREASE
  DECREASE
}

/// Adjustment reason enum
enum AdjustmentReason {
  DAMAGE
  THEFT
  LOSS
  FOUND
  COUNT_CORRECTION
  EXPIRED
  RETURN_TO_SUPPLIER
  SAMPLE
  INTERNAL_USE
  OTHER
}

/// Adjustment status enum
enum AdjustmentStatus {
  PENDING
  APPROVED
  REJECTED
  COMPLETED
}
```

#### Cycle Count Models

```prisma
/// Cycle count schedule
model CycleCount {
  id              String          @id @default(uuid())
  countNumber     String          @unique // COUNT-BRANCHCODE-YYYYMMDD-XXX
  branchId        String
  type            CycleCountType
  status          CycleCountStatus @default(SCHEDULED)
  scheduledDate   DateTime
  startedAt       DateTime?
  completedAt     DateTime?
  assignedTo      String?
  assignedToName  String?
  notes           String?
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  // Relations
  branch Branch           @relation(fields: [branchId], references: [id])
  items  CycleCountItem[]

  @@index([countNumber])
  @@index([branchId])
  @@index([status])
  @@index([scheduledDate])
}

/// Cycle count line item
model CycleCountItem {
  id              String   @id @default(uuid())
  cycleCountId    String
  productId       String
  batchId         String?
  expectedQuantity Int     // System quantity before count
  countedQuantity Int?     // Actual counted quantity
  variance        Int?     // Difference (counted - expected)
  notes           String?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  // Relations
  cycleCount CycleCount    @relation(fields: [cycleCountId], references: [id], onDelete: Cascade)
  product    Product       @relation(fields: [productId], references: [id])
  batch      ProductBatch? @relation(fields: [batchId], references: [id])

  @@index([cycleCountId])
  @@index([productId])
  @@index([batchId])
}

/// Cycle count type enum
enum CycleCountType {
  FULL          // Count all inventory
  PARTIAL       // Count specific products/categories
  ABC           // Count based on value (A items more frequently)
  RANDOM        // Random sample
}

/// Cycle count status enum
enum CycleCountStatus {
  SCHEDULED
  IN_PROGRESS
  COMPLETED
  CANCELLED
}
```

#### Inventory Transaction Log (Event Sourcing)

```prisma
/// Immutable inventory transaction log
model InventoryTransaction {
  id              String              @id @default(uuid())
  branchId        String
  productId       String
  batchId         String?
  transactionType InventoryTxnType
  quantityChange  Int                 // Positive for increase, negative for decrease
  quantityBefore  Int                 // Stock before transaction
  quantityAfter   Int                 // Stock after transaction
  unitCost        Float?              // Cost per unit (for valuation)
  referenceType   String              // e.g., "sale", "purchase_order", "adjustment"
  referenceId     String              // ID of related entity
  userId          String
  userName        String
  notes           String?
  timestamp       DateTime            @default(now())

  // Relations
  branch  Branch        @relation(fields: [branchId], references: [id])
  product Product       @relation(fields: [productId], references: [id])
  batch   ProductBatch? @relation(fields: [batchId], references: [id])

  @@index([branchId])
  @@index([productId])
  @@index([batchId])
  @@index([transactionType])
  @@index([referenceType, referenceId])
  @@index([timestamp])
}

/// Inventory transaction type enum
enum InventoryTxnType {
  SALE
  REFUND
  PURCHASE
  ADJUSTMENT_INCREASE
  ADJUSTMENT_DECREASE
  TRANSFER_OUT
  TRANSFER_IN
  CYCLE_COUNT_ADJUSTMENT
}
```

#### Reorder Configuration

```prisma
/// Reorder point configuration per product per branch
model ReorderConfig {
  id              String   @id @default(uuid())
  branchId        String
  productId       String
  minStock        Int      // Reorder point
  maxStock        Int      // Target stock level
  reorderQuantity Int      // Quantity to order
  supplierId      String?  // Preferred supplier
  isAutoReorder   Boolean  @default(false)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  // Relations
  branch   Branch   @relation(fields: [branchId], references: [id], onDelete: Cascade)
  product  Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  supplier Supplier? @relation(fields: [supplierId], references: [id])

  @@unique([branchId, productId])
  @@index([branchId])
  @@index([productId])
  @@index([isAutoReorder])
}
```

#### Schema Updates

```prisma
// Add to Branch model
model Branch {
  // ... existing fields

  // Relations
  purchaseOrders      PurchaseOrder[]
  stockAdjustments    StockAdjustment[]
  cycleCounts         CycleCount[]
  inventoryTransactions InventoryTransaction[]
  reorderConfigs      ReorderConfig[]
}

// Add to Product model
model Product {
  // ... existing fields

  // Relations
  supplierProducts      SupplierProduct[]
  purchaseOrderItems    PurchaseOrderItem[]
  poReceiptItems        POReceiptItem[]
  stockAdjustmentItems  StockAdjustmentItem[]
  cycleCountItems       CycleCountItem[]
  inventoryTransactions InventoryTransaction[]
  reorderConfigs        ReorderConfig[]
}

// Add to ProductBatch model
model ProductBatch {
  // ... existing fields

  // Relations
  stockAdjustmentItems  StockAdjustmentItem[]
  cycleCountItems       CycleCountItem[]
  inventoryTransactions InventoryTransaction[]
}
```

---

### 🏗️ Service Layer Architecture

#### PurchaseOrderService

```typescript
import { PrismaClient } from "@prisma/client";
import { EventBus } from "../core/EventBus";
import { AuditService } from "./AuditService";
import { InventoryTransactionService } from "./InventoryTransactionService";

/**
 * PurchaseOrderService
 * Handles purchase order lifecycle with receiving and inventory updates
 */
export class PurchaseOrderService {
  constructor(
    private prisma: PrismaClient,
    private eventBus: EventBus,
    private auditService: AuditService,
    private inventoryTxnService: InventoryTransactionService,
  ) {}

  // ============================================================================
  // PURCHASE ORDER CREATION
  // ============================================================================

  /**
   * Create purchase order
   */
  async createPurchaseOrder(
    input: CreatePurchaseOrderInput,
  ): Promise<PurchaseOrder> {
    return this.prisma
      .$transaction(async (tx) => {
        // 1. Generate PO number
        const poNumber = await this.generatePONumber(tx, input.branchId);

        // 2. Calculate totals
        const subtotal = input.items.reduce((sum, item) => {
          return sum + item.quantity * item.unitCost;
        }, 0);
        const taxAmount = subtotal * (input.taxRate || 0);
        const total = subtotal + taxAmount + (input.shippingCost || 0);

        // 3. Create PO
        const po = await tx.purchaseOrder.create({
          data: {
            poNumber,
            supplierId: input.supplierId,
            branchId: input.branchId,
            status: "DRAFT",
            orderDate: new Date(),
            expectedDate: input.expectedDate,
            subtotal,
            taxAmount,
            shippingCost: input.shippingCost || 0,
            total,
            notes: input.notes,
            createdBy: input.createdBy,
            createdByName: input.createdByName,
          },
        });

        // 4. Create PO items
        await Promise.all(
          input.items.map((item) =>
            tx.purchaseOrderItem.create({
              data: {
                purchaseOrderId: po.id,
                productId: item.productId,
                quantity: item.quantity,
                unitCost: item.unitCost,
                lineTotal: item.quantity * item.unitCost,
              },
            }),
          ),
        );

        return po;
      })
      .then(async (po) => {
        // Emit event
        this.eventBus.emit("purchase_order:created", {
          purchaseOrderId: po.id,
          branchId: po.branchId,
          total: po.total,
        });

        // Audit log
        await this.auditService.log({
          userId: input.createdBy,
          username: input.createdByName,
          branchId: po.branchId,
          action: "purchase_order:create",
          resource: "purchase_order",
          resourceId: po.id,
          details: JSON.stringify({
            poNumber: po.poNumber,
            supplier: input.supplierId,
            total: po.total,
          }),
          success: true,
        });

        return po;
      });
  }

  /**
   * Submit PO for approval
   */
  async submitForApproval(poId: string): Promise<PurchaseOrder> {
    const po = await this.prisma.purchaseOrder.update({
      where: { id: poId },
      data: {
        status: "PENDING_APPROVAL",
      },
    });

    this.eventBus.emit("purchase_order:submitted", {
      purchaseOrderId: po.id,
      branchId: po.branchId,
    });

    return po;
  }

  /**
   * Approve PO (manager action)
   */
  async approvePurchaseOrder(
    poId: string,
    approvedBy: string,
    approvedByName: string,
  ): Promise<PurchaseOrder> {
    const po = await this.prisma.purchaseOrder.update({
      where: { id: poId },
      data: {
        status: "APPROVED",
        approvedBy,
        approvedByName,
        approvedAt: new Date(),
      },
    });

    await this.auditService.log({
      userId: approvedBy,
      username: approvedByName,
      branchId: po.branchId,
      action: "purchase_order:approve",
      resource: "purchase_order",
      resourceId: po.id,
      success: true,
    });

    this.eventBus.emit("purchase_order:approved", {
      purchaseOrderId: po.id,
      branchId: po.branchId,
    });

    return po;
  }

  /**
   * Mark PO as ordered (sent to supplier)
   */
  async markAsOrdered(poId: string): Promise<PurchaseOrder> {
    return this.prisma.purchaseOrder.update({
      where: { id: poId },
      data: {
        status: "ORDERED",
      },
    });
  }

  // ============================================================================
  // RECEIVING
  // ============================================================================

  /**
   * Receive purchase order (full or partial)
   * Updates inventory and creates batch records
   */
  async receivePurchaseOrder(
    input: ReceivePurchaseOrderInput,
  ): Promise<POReceipt> {
    return this.prisma
      .$transaction(async (tx) => {
        // 1. Get PO with items
        const po = await tx.purchaseOrder.findUnique({
          where: { id: input.purchaseOrderId },
          include: { items: true },
        });

        if (!po) {
          throw new NotFoundError("Purchase order not found");
        }

        if (po.status !== "ORDERED" && po.status !== "PARTIALLY_RECEIVED") {
          throw new ValidationError(
            "Purchase order is not in receivable status",
          );
        }

        // 2. Generate receipt number
        const receiptNumber = await this.generateReceiptNumber(tx, po.poNumber);

        // 3. Create receipt
        const receipt = await tx.pOReceipt.create({
          data: {
            purchaseOrderId: po.id,
            receiptNumber,
            receivedBy: input.receivedBy,
            receivedByName: input.receivedByName,
            receivedDate: new Date(),
            notes: input.notes,
          },
        });

        // 4. Process received items
        for (const receivedItem of input.items) {
          const poItem = po.items.find(
            (i) => i.id === receivedItem.purchaseOrderItemId,
          );
          if (!poItem) {
            throw new ValidationError(
              `PO item ${receivedItem.purchaseOrderItemId} not found`,
            );
          }

          // Create receipt item
          await tx.pOReceiptItem.create({
            data: {
              receiptId: receipt.id,
              purchaseOrderItemId: poItem.id,
              productId: poItem.productId,
              quantityReceived: receivedItem.quantityReceived,
              batchNumber: receivedItem.batchNumber,
              expiryDate: receivedItem.expiryDate,
              actualUnitCost: receivedItem.actualUnitCost || poItem.unitCost,
            },
          });

          // Update PO item received quantity
          await tx.purchaseOrderItem.update({
            where: { id: poItem.id },
            data: {
              quantityReceived: {
                increment: receivedItem.quantityReceived,
              },
            },
          });

          // Create or update batch
          if (receivedItem.batchNumber && receivedItem.expiryDate) {
            await tx.productBatch.upsert({
              where: {
                productId_batchNumber: {
                  productId: poItem.productId,
                  batchNumber: receivedItem.batchNumber,
                },
              },
              create: {
                productId: poItem.productId,
                batchNumber: receivedItem.batchNumber,
                expiryDate: receivedItem.expiryDate,
                purchasePrice: receivedItem.actualUnitCost || poItem.unitCost,
                branchId: po.branchId,
                quantity: receivedItem.quantityReceived,
                supplier: po.supplierId,
              },
              update: {
                quantity: {
                  increment: receivedItem.quantityReceived,
                },
              },
            });
          }

          // Update branch inventory
          await tx.branchInventory.upsert({
            where: {
              branchId_productId: {
                branchId: po.branchId,
                productId: poItem.productId,
              },
            },
            create: {
              branchId: po.branchId,
              productId: poItem.productId,
              stock: receivedItem.quantityReceived,
            },
            update: {
              stock: {
                increment: receivedItem.quantityReceived,
              },
            },
          });

          // Log inventory transaction
          await this.inventoryTxnService.logTransaction(tx, {
            branchId: po.branchId,
            productId: poItem.productId,
            batchId: receivedItem.batchNumber ? undefined : null, // TODO: Get batch ID
            transactionType: "PURCHASE",
            quantityChange: receivedItem.quantityReceived,
            unitCost: receivedItem.actualUnitCost || poItem.unitCost,
            referenceType: "purchase_order",
            referenceId: po.id,
            userId: input.receivedBy,
            userName: input.receivedByName,
            notes: `Received from PO ${po.poNumber}`,
          });
        }

        // 5. Update PO status
        const updatedPO = await tx.purchaseOrder.findUnique({
          where: { id: po.id },
          include: { items: true },
        });

        const allReceived = updatedPO!.items.every(
          (item) => item.quantityReceived >= item.quantity,
        );
        const anyReceived = updatedPO!.items.some(
          (item) => item.quantityReceived > 0,
        );

        await tx.purchaseOrder.update({
          where: { id: po.id },
          data: {
            status: allReceived
              ? "RECEIVED"
              : anyReceived
                ? "PARTIALLY_RECEIVED"
                : "ORDERED",
            receivedDate: allReceived ? new Date() : null,
          },
        });

        return receipt;
      })
      .then(async (receipt) => {
        // Emit event
        this.eventBus.emit("purchase_order:received", {
          purchaseOrderId: input.purchaseOrderId,
          receiptId: receipt.id,
        });

        // Audit log
        await this.auditService.log({
          userId: input.receivedBy,
          username: input.receivedByName,
          action: "purchase_order:receive",
          resource: "purchase_order",
          resourceId: input.purchaseOrderId,
          details: JSON.stringify({
            receiptNumber: receipt.receiptNumber,
            itemCount: input.items.length,
          }),
          success: true,
        });

        return receipt;
      });
  }

  // ============================================================================
  // QUERIES
  // ============================================================================

  /**
   * Get purchase order by ID
   */
  async getPurchaseOrderById(id: string): Promise<PurchaseOrder | null> {
    return this.prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        supplier: true,
        branch: true,
        items: {
          include: {
            product: true,
          },
        },
        receipts: {
          include: {
            items: true,
          },
        },
      },
    });
  }

  /**
   * Get purchase orders for branch
   */
  async getPurchaseOrdersByBranch(
    branchId: string,
    filters?: POFilters,
  ): Promise<PurchaseOrder[]> {
    return this.prisma.purchaseOrder.findMany({
      where: {
        branchId,
        status: filters?.status,
        orderDate:
          filters?.startDate || filters?.endDate
            ? {
                gte: filters?.startDate,
                lte: filters?.endDate,
              }
            : undefined,
      },
      include: {
        supplier: true,
        items: true,
      },
      orderBy: {
        orderDate: "desc",
      },
    });
  }

  /**
   * Get pending POs (ordered but not fully received)
   */
  async getPendingPurchaseOrders(branchId?: string): Promise<PurchaseOrder[]> {
    return this.prisma.purchaseOrder.findMany({
      where: {
        branchId,
        status: {
          in: ["ORDERED", "PARTIALLY_RECEIVED"],
        },
      },
      include: {
        supplier: true,
        items: true,
      },
      orderBy: {
        expectedDate: "asc",
      },
    });
  }

  // ============================================================================
  // HELPERS
  // ============================================================================

  /**
   * Generate PO number
   */
  private async generatePONumber(tx: any, branchId: string): Promise<string> {
    const branch = await tx.branch.findUnique({
      where: { id: branchId },
    });

    const today = new Date();
    const dateStr = today.toISOString().split("T")[0]?.replace(/-/g, "");

    const count = await tx.purchaseOrder.count({
      where: {
        branchId,
        createdAt: {
          gte: new Date(today.setHours(0, 0, 0, 0)),
          lte: new Date(today.setHours(23, 59, 59, 999)),
        },
      },
    });

    const sequence = (count + 1).toString().padStart(3, "0");

    return `PO-${branch!.code}-${dateStr}-${sequence}`;
  }

  /**
   * Generate receipt number
   */
  private async generateReceiptNumber(
    tx: any,
    poNumber: string,
  ): Promise<string> {
    const count = await tx.pOReceipt.count({
      where: {
        receiptNumber: {
          startsWith: `RECEIPT-${poNumber}`,
        },
      },
    });

    const sequence = (count + 1).toString().padStart(3, "0");

    return `RECEIPT-${poNumber}-${sequence}`;
  }
}
```

---

#### StockAdjustmentService

```typescript
/**
 * StockAdjustmentService
 * Handles manual inventory adjustments with approval workflow
 */
export class StockAdjustmentService {
  constructor(
    private prisma: PrismaClient,
    private eventBus: EventBus,
    private auditService: AuditService,
    private inventoryTxnService: InventoryTransactionService,
  ) {}

  // ============================================================================
  // ADJUSTMENT CREATION
  // ============================================================================

  /**
   * Create stock adjustment
   */
  async createStockAdjustment(
    input: CreateStockAdjustmentInput,
  ): Promise<StockAdjustment> {
    return this.prisma
      .$transaction(async (tx) => {
        // 1. Generate adjustment number
        const adjustmentNumber = await this.generateAdjustmentNumber(
          tx,
          input.branchId,
        );

        // 2. Determine if approval is needed
        const needsApproval = this.requiresApproval(input);

        // 3. Create adjustment
        const adjustment = await tx.stockAdjustment.create({
          data: {
            adjustmentNumber,
            branchId: input.branchId,
            type: input.type,
            reason: input.reason,
            reasonDetails: input.reasonDetails,
            status: needsApproval ? "PENDING" : "APPROVED",
            createdBy: input.createdBy,
            createdByName: input.createdByName,
            approvedBy: needsApproval ? null : input.createdBy,
            approvedByName: needsApproval ? null : input.createdByName,
            approvedAt: needsApproval ? null : new Date(),
            notes: input.notes,
          },
        });

        // 4. Create adjustment items
        await Promise.all(
          input.items.map((item) =>
            tx.stockAdjustmentItem.create({
              data: {
                stockAdjustmentId: adjustment.id,
                productId: item.productId,
                batchId: item.batchId,
                quantityChange: item.quantityChange,
                costPerUnit: item.costPerUnit,
              },
            }),
          ),
        );

        // 5. If auto-approved, apply immediately
        if (!needsApproval) {
          await this.applyAdjustment(
            tx,
            adjustment.id,
            input.createdBy,
            input.createdByName,
          );
        }

        return adjustment;
      })
      .then(async (adjustment) => {
        // Emit event
        this.eventBus.emit("stock_adjustment:created", {
          adjustmentId: adjustment.id,
          branchId: adjustment.branchId,
          needsApproval: adjustment.status === "PENDING",
        });

        // Audit log
        await this.auditService.log({
          userId: input.createdBy,
          username: input.createdByName,
          branchId: adjustment.branchId,
          action: "stock_adjustment:create",
          resource: "stock_adjustment",
          resourceId: adjustment.id,
          details: JSON.stringify({
            adjustmentNumber: adjustment.adjustmentNumber,
            type: adjustment.type,
            reason: adjustment.reason,
            itemCount: input.items.length,
          }),
          success: true,
        });

        return adjustment;
      });
  }

  /**
   * Approve stock adjustment
   */
  async approveStockAdjustment(
    adjustmentId: string,
    approvedBy: string,
    approvedByName: string,
  ): Promise<StockAdjustment> {
    return this.prisma
      .$transaction(async (tx) => {
        // 1. Get adjustment
        const adjustment = await tx.stockAdjustment.findUnique({
          where: { id: adjustmentId },
          include: { items: true },
        });

        if (!adjustment) {
          throw new NotFoundError("Stock adjustment not found");
        }

        if (adjustment.status !== "PENDING") {
          throw new ValidationError("Adjustment is not pending approval");
        }

        // 2. Update status
        const updated = await tx.stockAdjustment.update({
          where: { id: adjustmentId },
          data: {
            status: "APPROVED",
            approvedBy,
            approvedByName,
            approvedAt: new Date(),
          },
        });

        // 3. Apply adjustment to inventory
        await this.applyAdjustment(
          tx,
          adjustmentId,
          approvedBy,
          approvedByName,
        );

        return updated;
      })
      .then(async (adjustment) => {
        // Emit event
        this.eventBus.emit("stock_adjustment:approved", {
          adjustmentId: adjustment.id,
          branchId: adjustment.branchId,
        });

        // Audit log
        await this.auditService.log({
          userId: approvedBy,
          username: approvedByName,
          branchId: adjustment.branchId,
          action: "stock_adjustment:approve",
          resource: "stock_adjustment",
          resourceId: adjustment.id,
          success: true,
        });

        return adjustment;
      });
  }

  /**
   * Reject stock adjustment
   */
  async rejectStockAdjustment(
    adjustmentId: string,
    rejectedBy: string,
    rejectedByName: string,
    reason: string,
  ): Promise<StockAdjustment> {
    const adjustment = await this.prisma.stockAdjustment.update({
      where: { id: adjustmentId },
      data: {
        status: "REJECTED",
        approvedBy: rejectedBy,
        approvedByName: rejectedByName,
        approvedAt: new Date(),
        rejectedReason: reason,
      },
    });

    await this.auditService.log({
      userId: rejectedBy,
      username: rejectedByName,
      branchId: adjustment.branchId,
      action: "stock_adjustment:reject",
      resource: "stock_adjustment",
      resourceId: adjustment.id,
      details: JSON.stringify({ reason }),
      success: true,
    });

    return adjustment;
  }

  // ============================================================================
  // INVENTORY UPDATES
  // ============================================================================

  /**
   * Apply adjustment to inventory
   */
  private async applyAdjustment(
    tx: any,
    adjustmentId: string,
    userId: string,
    userName: string,
  ): Promise<void> {
    const adjustment = await tx.stockAdjustment.findUnique({
      where: { id: adjustmentId },
      include: { items: true },
    });

    if (!adjustment) {
      throw new NotFoundError("Adjustment not found");
    }

    for (const item of adjustment.items) {
      // Get current inventory
      const inventory = await tx.branchInventory.findUnique({
        where: {
          branchId_productId: {
            branchId: adjustment.branchId,
            productId: item.productId,
          },
        },
      });

      const currentStock = inventory?.stock || 0;
      const newStock = currentStock + item.quantityChange;

      // Prevent negative stock
      if (newStock < 0) {
        throw new ValidationError(
          `Adjustment would result in negative stock for product ${item.productId}`,
        );
      }

      // Update inventory
      await tx.branchInventory.upsert({
        where: {
          branchId_productId: {
            branchId: adjustment.branchId,
            productId: item.productId,
          },
        },
        create: {
          branchId: adjustment.branchId,
          productId: item.productId,
          stock: newStock,
        },
        update: {
          stock: newStock,
        },
      });

      // Update batch if specified
      if (item.batchId) {
        await tx.productBatch.update({
          where: { id: item.batchId },
          data: {
            quantity: {
              increment: item.quantityChange,
            },
          },
        });
      }

      // Log inventory transaction
      const txnType =
        item.quantityChange > 0 ? "ADJUSTMENT_INCREASE" : "ADJUSTMENT_DECREASE";

      await this.inventoryTxnService.logTransaction(tx, {
        branchId: adjustment.branchId,
        productId: item.productId,
        batchId: item.batchId,
        transactionType: txnType,
        quantityChange: item.quantityChange,
        quantityBefore: currentStock,
        quantityAfter: newStock,
        unitCost: item.costPerUnit,
        referenceType: "stock_adjustment",
        referenceId: adjustment.id,
        userId,
        userName,
        notes: `${adjustment.reason}: ${adjustment.reasonDetails || ""}`,
      });
    }

    // Mark adjustment as completed
    await tx.stockAdjustment.update({
      where: { id: adjustmentId },
      data: {
        status: "COMPLETED",
      },
    });
  }

  /**
   * Determine if adjustment requires approval
   */
  private requiresApproval(input: CreateStockAdjustmentInput): boolean {
    // Decreases always require approval
    if (input.type === "DECREASE") {
      return true;
    }

    // Large increases require approval (threshold: 100 units)
    const totalIncrease = input.items.reduce((sum, item) => {
      return sum + Math.abs(item.quantityChange);
    }, 0);

    if (totalIncrease > 100) {
      return true;
    }

    // Certain reasons always require approval
    const requiresApprovalReasons = ["THEFT", "LOSS", "EXPIRED"];
    if (requiresApprovalReasons.includes(input.reason)) {
      return true;
    }

    return false;
  }

  // ============================================================================
  // QUERIES
  // ============================================================================

  /**
   * Get pending adjustments
   */
  async getPendingAdjustments(branchId?: string): Promise<StockAdjustment[]> {
    return this.prisma.stockAdjustment.findMany({
      where: {
        branchId,
        status: "PENDING",
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });
  }

  /**
   * Get adjustment history
   */
  async getAdjustmentHistory(
    branchId: string,
    filters?: AdjustmentFilters,
  ): Promise<StockAdjustment[]> {
    return this.prisma.stockAdjustment.findMany({
      where: {
        branchId,
        type: filters?.type,
        reason: filters?.reason,
        status: filters?.status,
        createdAt:
          filters?.startDate || filters?.endDate
            ? {
                gte: filters?.startDate,
                lte: filters?.endDate,
              }
            : undefined,
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  /**
   * Generate adjustment number
   */
  private async generateAdjustmentNumber(
    tx: any,
    branchId: string,
  ): Promise<string> {
    const branch = await tx.branch.findUnique({
      where: { id: branchId },
    });

    const today = new Date();
    const dateStr = today.toISOString().split("T")[0]?.replace(/-/g, "");

    const count = await tx.stockAdjustment.count({
      where: {
        branchId,
        createdAt: {
          gte: new Date(today.setHours(0, 0, 0, 0)),
          lte: new Date(today.setHours(23, 59, 59, 999)),
        },
      },
    });

    const sequence = (count + 1).toString().padStart(3, "0");

    return `ADJ-${branch!.code}-${dateStr}-${sequence}`;
  }
}
```

---

#### CycleCountService

```typescript
/**
 * CycleCountService
 * Handles cycle counting with variance detection and automatic adjustments
 */
export class CycleCountService {
  constructor(
    private prisma: PrismaClient,
    private eventBus: EventBus,
    private auditService: AuditService,
    private stockAdjustmentService: StockAdjustmentService,
  ) {}

  // ============================================================================
  // CYCLE COUNT SCHEDULING
  // ============================================================================

  /**
   * Schedule cycle count
   */
  async scheduleCycleCount(
    input: ScheduleCycleCountInput,
  ): Promise<CycleCount> {
    return this.prisma
      .$transaction(async (tx) => {
        // 1. Generate count number
        const countNumber = await this.generateCountNumber(tx, input.branchId);

        // 2. Create cycle count
        const cycleCount = await tx.cycleCount.create({
          data: {
            countNumber,
            branchId: input.branchId,
            type: input.type,
            status: "SCHEDULED",
            scheduledDate: input.scheduledDate,
            assignedTo: input.assignedTo,
            assignedToName: input.assignedToName,
            notes: input.notes,
          },
        });

        // 3. Determine products to count
        const products = await this.selectProductsForCount(
          tx,
          input.branchId,
          input.type,
          input.productIds,
        );

        // 4. Create count items
        await Promise.all(
          products.map(async (product) => {
            const inventory = await tx.branchInventory.findUnique({
              where: {
                branchId_productId: {
                  branchId: input.branchId,
                  productId: product.id,
                },
              },
            });

            return tx.cycleCountItem.create({
              data: {
                cycleCountId: cycleCount.id,
                productId: product.id,
                expectedQuantity: inventory?.stock || 0,
              },
            });
          }),
        );

        return cycleCount;
      })
      .then(async (cycleCount) => {
        // Emit event
        this.eventBus.emit("cycle_count:scheduled", {
          cycleCountId: cycleCount.id,
          branchId: cycleCount.branchId,
          scheduledDate: cycleCount.scheduledDate,
        });

        return cycleCount;
      });
  }

  /**
   * Start cycle count
   */
  async startCycleCount(
    countId: string,
    userId: string,
    userName: string,
  ): Promise<CycleCount> {
    const cycleCount = await this.prisma.cycleCount.update({
      where: { id: countId },
      data: {
        status: "IN_PROGRESS",
        startedAt: new Date(),
        assignedTo: userId,
        assignedToName: userName,
      },
    });

    this.eventBus.emit("cycle_count:started", {
      cycleCountId: cycleCount.id,
      branchId: cycleCount.branchId,
    });

    return cycleCount;
  }

  // ============================================================================
  // COUNTING
  // ============================================================================

  /**
   * Update count for item
   */
  async updateCountItem(
    itemId: string,
    countedQuantity: number,
    notes?: string,
  ): Promise<CycleCountItem> {
    const item = await this.prisma.cycleCountItem.update({
      where: { id: itemId },
      data: {
        countedQuantity,
        variance:
          countedQuantity -
          (await this.prisma.cycleCountItem.findUnique({
            where: { id: itemId },
          }))!.expectedQuantity,
        notes,
      },
    });

    return item;
  }

  /**
   * Complete cycle count
   * Creates stock adjustments for variances
   */
  async completeCycleCount(
    countId: string,
    userId: string,
    userName: string,
  ): Promise<CycleCount> {
    return this.prisma
      .$transaction(async (tx) => {
        // 1. Get cycle count with items
        const cycleCount = await tx.cycleCount.findUnique({
          where: { id: countId },
          include: { items: true },
        });

        if (!cycleCount) {
          throw new NotFoundError("Cycle count not found");
        }

        if (cycleCount.status !== "IN_PROGRESS") {
          throw new ValidationError("Cycle count is not in progress");
        }

        // 2. Check all items are counted
        const uncountedItems = cycleCount.items.filter(
          (item) => item.countedQuantity === null,
        );

        if (uncountedItems.length > 0) {
          throw new ValidationError(
            `${uncountedItems.length} items have not been counted`,
          );
        }

        // 3. Create adjustments for variances
        const varianceItems = cycleCount.items.filter(
          (item) => item.variance !== 0,
        );

        if (varianceItems.length > 0) {
          // Group by increase/decrease
          const increases = varianceItems.filter((item) => item.variance! > 0);
          const decreases = varianceItems.filter((item) => item.variance! < 0);

          // Create adjustment for increases
          if (increases.length > 0) {
            await this.stockAdjustmentService.createStockAdjustment({
              branchId: cycleCount.branchId,
              type: "INCREASE",
              reason: "COUNT_CORRECTION",
              reasonDetails: `Cycle count ${cycleCount.countNumber}`,
              items: increases.map((item) => ({
                productId: item.productId,
                batchId: item.batchId,
                quantityChange: item.variance!,
                costPerUnit: null,
              })),
              createdBy: userId,
              createdByName: userName,
            });
          }

          // Create adjustment for decreases
          if (decreases.length > 0) {
            await this.stockAdjustmentService.createStockAdjustment({
              branchId: cycleCount.branchId,
              type: "DECREASE",
              reason: "COUNT_CORRECTION",
              reasonDetails: `Cycle count ${cycleCount.countNumber}`,
              items: decreases.map((item) => ({
                productId: item.productId,
                batchId: item.batchId,
                quantityChange: item.variance!,
                costPerUnit: null,
              })),
              createdBy: userId,
              createdByName: userName,
            });
          }
        }

        // 4. Mark cycle count as completed
        return tx.cycleCount.update({
          where: { id: countId },
          data: {
            status: "COMPLETED",
            completedAt: new Date(),
          },
        });
      })
      .then(async (cycleCount) => {
        // Emit event
        this.eventBus.emit("cycle_count:completed", {
          cycleCountId: cycleCount.id,
          branchId: cycleCount.branchId,
        });

        // Audit log
        await this.auditService.log({
          userId,
          username: userName,
          branchId: cycleCount.branchId,
          action: "cycle_count:complete",
          resource: "cycle_count",
          resourceId: cycleCount.id,
          success: true,
        });

        return cycleCount;
      });
  }

  // ============================================================================
  // PRODUCT SELECTION
  // ============================================================================

  /**
   * Select products for cycle count based on type
   */
  private async selectProductsForCount(
    tx: any,
    branchId: string,
    type: string,
    productIds?: string[],
  ): Promise<any[]> {
    switch (type) {
      case "FULL":
        // Count all products
        return tx.product.findMany({
          where: {
            isActive: true,
            branchInventory: {
              some: {
                branchId,
              },
            },
          },
        });

      case "PARTIAL":
        // Count specific products
        if (!productIds || productIds.length === 0) {
          throw new ValidationError("Product IDs required for partial count");
        }
        return tx.product.findMany({
          where: {
            id: {
              in: productIds,
            },
            isActive: true,
          },
        });

      case "ABC":
        // Count high-value items (A items)
        // A items: top 20% by value
        const inventory = await tx.branchInventory.findMany({
          where: {
            branchId,
            isActive: true,
          },
          include: {
            product: true,
          },
        });

        const withValue = inventory.map((inv) => ({
          ...inv,
          value: inv.stock * inv.product.price,
        }));

        withValue.sort((a, b) => b.value - a.value);

        const aItemCount = Math.ceil(withValue.length * 0.2);
        const aItems = withValue.slice(0, aItemCount);

        return aItems.map((item) => item.product);

      case "RANDOM":
        // Random sample (10% of products)
        const allProducts = await tx.product.findMany({
          where: {
            isActive: true,
            branchInventory: {
              some: {
                branchId,
              },
            },
          },
        });

        const sampleSize = Math.ceil(allProducts.length * 0.1);
        const shuffled = allProducts.sort(() => Math.random() - 0.5);

        return shuffled.slice(0, sampleSize);

      default:
        throw new ValidationError(`Unsupported count type: ${type}`);
    }
  }

  // ============================================================================
  // QUERIES
  // ============================================================================

  /**
   * Get scheduled cycle counts
   */
  async getScheduledCounts(branchId?: string): Promise<CycleCount[]> {
    return this.prisma.cycleCount.findMany({
      where: {
        branchId,
        status: "SCHEDULED",
      },
      include: {
        items: true,
      },
      orderBy: {
        scheduledDate: "asc",
      },
    });
  }

  /**
   * Get cycle count by ID
   */
  async getCycleCountById(id: string): Promise<CycleCount | null> {
    return this.prisma.cycleCount.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });
  }

  /**
   * Get count accuracy metrics
   */
  async getCountAccuracyMetrics(
    branchId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<CountAccuracyMetrics> {
    const counts = await this.prisma.cycleCount.findMany({
      where: {
        branchId,
        status: "COMPLETED",
        completedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        items: true,
      },
    });

    const totalItems = counts.reduce((sum, c) => sum + c.items.length, 0);
    const itemsWithVariance = counts.reduce((sum, c) => {
      return sum + c.items.filter((i) => i.variance !== 0).length;
    }, 0);

    const totalVariance = counts.reduce((sum, c) => {
      return (
        sum +
        c.items.reduce((itemSum, i) => {
          return itemSum + Math.abs(i.variance || 0);
        }, 0)
      );
    }, 0);

    return {
      countCount: counts.length,
      totalItems,
      itemsWithVariance,
      accuracyRate:
        totalItems > 0
          ? ((totalItems - itemsWithVariance) / totalItems) * 100
          : 100,
      averageVariance: totalItems > 0 ? totalVariance / totalItems : 0,
    };
  }

  /**
   * Generate count number
   */
  private async generateCountNumber(
    tx: any,
    branchId: string,
  ): Promise<string> {
    const branch = await tx.branch.findUnique({
      where: { id: branchId },
    });

    const today = new Date();
    const dateStr = today.toISOString().split("T")[0]?.replace(/-/g, "");

    const count = await tx.cycleCount.count({
      where: {
        branchId,
        createdAt: {
          gte: new Date(today.setHours(0, 0, 0, 0)),
          lte: new Date(today.setHours(23, 59, 59, 999)),
        },
      },
    });

    const sequence = (count + 1).toString().padStart(3, "0");

    return `COUNT-${branch!.code}-${dateStr}-${sequence}`;
  }
}
```

---

#### ReorderService

```typescript
/**
 * ReorderService
 * Handles automated reordering based on min/max stock levels
 */
export class ReorderService {
  constructor(
    private prisma: PrismaClient,
    private eventBus: EventBus,
    private purchaseOrderService: PurchaseOrderService,
  ) {}

  // ============================================================================
  // REORDER CONFIGURATION
  // ============================================================================

  /**
   * Set reorder configuration for product
   */
  async setReorderConfig(input: SetReorderConfigInput): Promise<ReorderConfig> {
    return this.prisma.reorderConfig.upsert({
      where: {
        branchId_productId: {
          branchId: input.branchId,
          productId: input.productId,
        },
      },
      create: {
        branchId: input.branchId,
        productId: input.productId,
        minStock: input.minStock,
        maxStock: input.maxStock,
        reorderQuantity: input.reorderQuantity,
        supplierId: input.supplierId,
        isAutoReorder: input.isAutoReorder,
      },
      update: {
        minStock: input.minStock,
        maxStock: input.maxStock,
        reorderQuantity: input.reorderQuantity,
        supplierId: input.supplierId,
        isAutoReorder: input.isAutoReorder,
      },
    });
  }

  /**
   * Get reorder configuration
   */
  async getReorderConfig(
    branchId: string,
    productId: string,
  ): Promise<ReorderConfig | null> {
    return this.prisma.reorderConfig.findUnique({
      where: {
        branchId_productId: {
          branchId,
          productId,
        },
      },
      include: {
        product: true,
        supplier: true,
      },
    });
  }

  // ============================================================================
  // REORDER DETECTION
  // ============================================================================

  /**
   * Get products that need reordering
   */
  async getReorderSuggestions(branchId: string): Promise<ReorderSuggestion[]> {
    // Get all products with reorder config
    const configs = await this.prisma.reorderConfig.findMany({
      where: {
        branchId,
      },
      include: {
        product: true,
        supplier: true,
        branch: true,
      },
    });

    const suggestions: ReorderSuggestion[] = [];

    for (const config of configs) {
      // Get current stock
      const inventory = await this.prisma.branchInventory.findUnique({
        where: {
          branchId_productId: {
            branchId,
            productId: config.productId,
          },
        },
      });

      const currentStock = inventory?.stock || 0;

      // Check if below reorder point
      if (currentStock <= config.minStock) {
        // Calculate suggested order quantity
        const suggestedQuantity =
          config.reorderQuantity || config.maxStock - currentStock;

        // Get supplier info
        const supplierProduct = config.supplierId
          ? await this.prisma.supplierProduct.findUnique({
              where: {
                supplierId_productId: {
                  supplierId: config.supplierId,
                  productId: config.productId,
                },
              },
            })
          : null;

        suggestions.push({
          productId: config.productId,
          productName: config.product.name,
          sku: config.product.sku,
          currentStock,
          minStock: config.minStock,
          maxStock: config.maxStock,
          suggestedQuantity,
          supplierId: config.supplierId,
          supplierName: config.supplier?.name,
          unitCost: supplierProduct?.unitCost || config.product.price,
          estimatedCost:
            suggestedQuantity *
            (supplierProduct?.unitCost || config.product.price),
          leadTimeDays:
            supplierProduct?.leadTimeDays || config.supplier?.leadTimeDays || 7,
          isAutoReorder: config.isAutoReorder,
        });
      }
    }

    return suggestions.sort((a, b) => {
      // Sort by urgency (lowest stock first)
      const aUrgency = a.currentStock / a.minStock;
      const bUrgency = b.currentStock / b.minStock;
      return aUrgency - bUrgency;
    });
  }

  /**
   * Generate purchase orders for reorder suggestions
   */
  async generateReorderPurchaseOrders(
    branchId: string,
    userId: string,
    userName: string,
  ): Promise<PurchaseOrder[]> {
    const suggestions = await this.getReorderSuggestions(branchId);

    // Filter to auto-reorder only
    const autoReorderSuggestions = suggestions.filter((s) => s.isAutoReorder);

    if (autoReorderSuggestions.length === 0) {
      return [];
    }

    // Group by supplier
    const bySupplier = autoReorderSuggestions.reduce(
      (acc, suggestion) => {
        const supplierId = suggestion.supplierId || "no-supplier";
        if (!acc[supplierId]) {
          acc[supplierId] = [];
        }
        acc[supplierId].push(suggestion);
        return acc;
      },
      {} as Record<string, ReorderSuggestion[]>,
    );

    // Create PO for each supplier
    const purchaseOrders: PurchaseOrder[] = [];

    for (const [supplierId, items] of Object.entries(bySupplier)) {
      if (supplierId === "no-supplier") {
        continue; // Skip items without supplier
      }

      const po = await this.purchaseOrderService.createPurchaseOrder({
        branchId,
        supplierId,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.suggestedQuantity,
          unitCost: item.unitCost,
        })),
        expectedDate: this.calculateExpectedDate(items[0].leadTimeDays),
        notes: "Auto-generated reorder",
        createdBy: userId,
        createdByName: userName,
      });

      purchaseOrders.push(po);
    }

    // Emit event
    this.eventBus.emit("reorder:auto_generated", {
      branchId,
      poCount: purchaseOrders.length,
      itemCount: autoReorderSuggestions.length,
    });

    return purchaseOrders;
  }

  /**
   * Calculate expected delivery date based on lead time
   */
  private calculateExpectedDate(leadTimeDays: number): Date {
    const date = new Date();
    date.setDate(date.getDate() + leadTimeDays);
    return date;
  }

  // ============================================================================
  // BACKGROUND JOB
  // ============================================================================

  /**
   * Run automated reordering (scheduled job)
   * Should run daily
   */
  async runAutomatedReordering(): Promise<void> {
    // Get all branches with auto-reorder enabled
    const branches = await this.prisma.branch.findMany({
      where: {
        isActive: true,
      },
    });

    for (const branch of branches) {
      try {
        const suggestions = await this.getReorderSuggestions(branch.id);
        const autoReorderCount = suggestions.filter(
          (s) => s.isAutoReorder,
        ).length;

        if (autoReorderCount > 0) {
          // Generate POs (use system user)
          await this.generateReorderPurchaseOrders(
            branch.id,
            "system",
            "Automated Reorder System",
          );

          console.log(
            `Generated ${autoReorderCount} reorder POs for branch ${branch.name}`,
          );
        }
      } catch (error) {
        console.error(
          `Failed to generate reorder POs for branch ${branch.name}:`,
          error,
        );
      }
    }
  }
}
```

---

#### InventoryTransactionService

```typescript
/**
 * InventoryTransactionService
 * Handles immutable inventory transaction logging (event sourcing)
 */
export class InventoryTransactionService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Log inventory transaction
   * This is the ONLY way to record inventory changes
   */
  async logTransaction(
    tx: any,
    input: LogInventoryTransactionInput,
  ): Promise<InventoryTransaction> {
    // Get current stock
    const inventory = await tx.branchInventory.findUnique({
      where: {
        branchId_productId: {
          branchId: input.branchId,
          productId: input.productId,
        },
      },
    });

    const quantityBefore = inventory?.stock || 0;
    const quantityAfter =
      input.quantityAfter !== undefined
        ? input.quantityAfter
        : quantityBefore + input.quantityChange;

    // Create immutable transaction record
    return tx.inventoryTransaction.create({
      data: {
        branchId: input.branchId,
        productId: input.productId,
        batchId: input.batchId,
        transactionType: input.transactionType,
        quantityChange: input.quantityChange,
        quantityBefore,
        quantityAfter,
        unitCost: input.unitCost,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        userId: input.userId,
        userName: input.userName,
        notes: input.notes,
        timestamp: new Date(),
      },
    });
  }

  /**
   * Get transaction history for product
   */
  async getTransactionHistory(
    branchId: string,
    productId: string,
    limit: number = 100,
  ): Promise<InventoryTransaction[]> {
    return this.prisma.inventoryTransaction.findMany({
      where: {
        branchId,
        productId,
      },
      orderBy: {
        timestamp: "desc",
      },
      take: limit,
    });
  }

  /**
   * Get transactions by type
   */
  async getTransactionsByType(
    branchId: string,
    transactionType: string,
    startDate: Date,
    endDate: Date,
  ): Promise<InventoryTransaction[]> {
    return this.prisma.inventoryTransaction.findMany({
      where: {
        branchId,
        transactionType: transactionType as any,
        timestamp: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        product: true,
      },
      orderBy: {
        timestamp: "desc",
      },
    });
  }

  /**
   * Reconstruct inventory at specific point in time
   * Uses event sourcing to replay transactions
   */
  async reconstructInventoryAtTime(
    branchId: string,
    productId: string,
    targetDate: Date,
  ): Promise<number> {
    const transactions = await this.prisma.inventoryTransaction.findMany({
      where: {
        branchId,
        productId,
        timestamp: {
          lte: targetDate,
        },
      },
      orderBy: {
        timestamp: "asc",
      },
    });

    // Replay transactions
    let stock = 0;
    for (const txn of transactions) {
      stock += txn.quantityChange;
    }

    return stock;
  }

  /**
   * Get inventory movement report
   */
  async getInventoryMovementReport(
    branchId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<InventoryMovementReport> {
    const transactions = await this.prisma.inventoryTransaction.findMany({
      where: {
        branchId,
        timestamp: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        product: true,
      },
    });

    // Group by product
    const byProduct = transactions.reduce(
      (acc, txn) => {
        const key = txn.productId;
        if (!acc[key]) {
          acc[key] = {
            productId: txn.productId,
            productName: txn.product.name,
            sku: txn.product.sku,
            sales: 0,
            purchases: 0,
            adjustments: 0,
            transfers: 0,
            netChange: 0,
          };
        }

        switch (txn.transactionType) {
          case "SALE":
            acc[key].sales += Math.abs(txn.quantityChange);
            break;
          case "PURCHASE":
            acc[key].purchases += txn.quantityChange;
            break;
          case "ADJUSTMENT_INCREASE":
          case "ADJUSTMENT_DECREASE":
            acc[key].adjustments += txn.quantityChange;
            break;
          case "TRANSFER_IN":
          case "TRANSFER_OUT":
            acc[key].transfers += txn.quantityChange;
            break;
        }

        acc[key].netChange += txn.quantityChange;

        return acc;
      },
      {} as Record<string, any>,
    );

    return {
      period: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
      products: Object.values(byProduct),
      summary: {
        totalSales: Object.values(byProduct).reduce(
          (sum: number, p: any) => sum + p.sales,
          0,
        ),
        totalPurchases: Object.values(byProduct).reduce(
          (sum: number, p: any) => sum + p.purchases,
          0,
        ),
        totalAdjustments: Object.values(byProduct).reduce(
          (sum: number, p: any) => sum + p.adjustments,
          0,
        ),
      },
    };
  }
}
```

---

## [EXECUTE] - Implementation Plan

### ✨ Top Picks (Confidence-Weighted)

#### 1. Purchase Order Management (MUST HAVE - CRITICAL)

**Confidence: 85%**

**Why it stands out:** Foundation for inventory replenishment, proven workflow, essential for operations

**Key assumptions:**

- POs can be partially received over multiple shipments
- Approval workflow is single-level (manager only)
- Batch/lot information is captured on receipt
- Supplier lead times are manually configured
- Invoice matching is manual (not automated)

**What would change this:**

- If multi-level approval is required (manager → director)
- If electronic PO submission to suppliers is needed
- If automated invoice matching is required
- If consignment inventory is needed

**Alternative if <80%:** Start with simple PO creation and receiving, add approval later

**Implementation:**

1. Add Supplier, PurchaseOrder, POReceipt models
2. Implement PurchaseOrderService
3. Build PO creation UI
4. Add approval workflow
5. Build receiving UI with batch entry
6. Implement inventory updates on receipt
7. Add PO tracking and status updates

**First PR:** "feat: Add purchase order management with receiving"

---

#### 2. Inventory Transaction Log (MUST HAVE - CRITICAL)

**Confidence: 95%**

**Why it stands out:** Event sourcing pattern, complete audit trail, compliance requirement, enables time-travel queries

**Key assumptions:**

- All inventory changes go through transaction log
- Transactions are immutable (never updated/deleted)
- Log includes who/what/when/why for every change
- Can reconstruct inventory at any point in time
- Transaction log is never purged (compliance)

**What would change this:**

- If log size becomes too large (need archival strategy)
- If real-time queries are too slow (need materialized views)
- If distributed transactions are needed
- If blockchain-based immutability is required

**Alternative if <80%:** N/A - This is foundational for audit compliance

**Implementation:**

1. Add InventoryTransaction model
2. Implement InventoryTransactionService
3. Integrate with all inventory-changing operations
4. Add transaction history viewer
5. Implement time-travel reconstruction
6. Build inventory movement reports

**First PR:** "feat: Add immutable inventory transaction log (event sourcing)"

---

#### 3. Stock Adjustments with Approval (MUST HAVE)

**Confidence: 90%**

**Why it stands out:** Handles real-world scenarios (damage, theft, corrections), approval prevents fraud, audit trail

**Key assumptions:**

- Decreases always require manager approval
- Large increases require approval (>100 units)
- Reason codes are mandatory
- Adjustments are logged in transaction log
- Batch-specific adjustments are supported

**What would change this:**

- If approval thresholds vary by product value
- If multi-level approval is needed
- If photo evidence is required for damage
- If adjustments can be scheduled (future-dated)

**Alternative if <80%:** Start without approval, add later

**Implementation:**

1. Add StockAdjustment models
2. Implement StockAdjustmentService
3. Build adjustment creation UI
4. Add approval workflow
5. Integrate with transaction log
6. Build adjustment history and reports

**First PR:** "feat: Add stock adjustments with approval workflow"

---

#### 4. Cycle Counting (SHOULD HAVE)

**Confidence: 80%**

**Why it stands out:** Maintains inventory accuracy, prevents stock-outs, ABC analysis optimizes counting frequency

**Key assumptions:**

- Counts are scheduled (not ad-hoc initially)
- Variances create automatic adjustments
- ABC analysis based on value (not velocity)
- Full counts are quarterly, ABC counts are monthly
- Count accuracy is tracked over time

**What would change this:**

- If ad-hoc counts are needed
- If blind counting is required (hide expected quantity)
- If two-person verification is needed
- If mobile app for counting is required

**Alternative if <80%:** Start with full counts only, add ABC later

**Implementation:**

1. Add CycleCount models
2. Implement CycleCountService
3. Build count scheduling UI
4. Add count execution UI (mobile-friendly)
5. Implement variance detection
6. Auto-create adjustments for variances
7. Build accuracy metrics

**First PR:** "feat: Add cycle counting with ABC analysis"

---

#### 5. Automated Reordering (NICE TO HAVE)

**Confidence: 75%**

**Why it stands out:** Reduces manual work, prevents stock-outs, optimizes inventory levels

**Key assumptions:**

- Simple min/max logic (not ML-based)
- Reorder point is manually configured
- Supplier lead times are static
- Auto-generated POs require approval
- One preferred supplier per product

**What would change this:**

- If demand forecasting is needed
- If seasonal adjustments are required
- If multiple suppliers need comparison
- If safety stock calculations are complex

**Alternative if <80%:** Start with reorder suggestions only, add auto-generation later

**Implementation:**

1. Add ReorderConfig model
2. Implement ReorderService
3. Build reorder configuration UI
4. Add low stock detection
5. Implement reorder suggestions
6. Add auto-PO generation (background job)
7. Build reorder reports

**First PR:** "feat: Add automated reordering with min/max levels"

---

### 📊 Impact Assessment

**Affected Areas:**

- Database: New models (Supplier, PurchaseOrder, StockAdjustment, CycleCount, InventoryTransaction, ReorderConfig)
- Services: New PurchaseOrderService, StockAdjustmentService, CycleCountService, ReorderService, InventoryTransactionService
- API: New purchaseOrderRouter, inventoryRouter, cycleCountRouter
- Background jobs: Automated reordering, cycle count scheduling, PO reminders
- UI: PO management, receiving, stock adjustment, cycle counting, reorder config
- Event sourcing: Complete transaction log

**New Extension Points:**

- Custom approval rules
- Supplier integration APIs
- Invoice matching automation
- Demand forecasting
- Multi-warehouse transfers
- Consignment inventory

**Risks & Solutions:**

- **Risk:** Transaction log grows too large
  - **Solution:** Partition by date, archive old transactions, use compression
- **Risk:** Concurrent inventory updates cause conflicts
  - **Solution:** Use optimistic locking, retry logic, queue updates
- **Risk:** Automated reordering creates too many POs
  - **Solution:** Add approval threshold, batch by supplier, daily limits
- **Risk:** Cycle count disrupts operations
  - **Solution:** Schedule during off-peak, partial counts, mobile app
- **Risk:** Partial PO receiving is complex
  - **Solution:** Clear UI, track received vs ordered, allow over/under receiving

**Refactoring Needs:**

- Extract inventory update logic to single service
- Implement transaction retry mechanism
- Add event sourcing framework
- Create approval workflow abstraction
- Build notification system for low stock

---

### ⚡ Next Move

**Phase 1: Foundation (Week 1-2)**

1. Add InventoryTransaction model
2. Implement InventoryTransactionService
3. Add Supplier model
4. Implement supplier management
5. Build supplier UI

**Phase 2: Purchase Orders (Week 2-3)**

1. Add PurchaseOrder models
2. Implement PurchaseOrderService
3. Build PO creation UI
4. Add approval workflow
5. Build receiving UI
6. Integrate with transaction log

**Phase 3: Stock Adjustments (Week 3-4)**

1. Add StockAdjustment models
2. Implement StockAdjustmentService
3. Build adjustment UI
4. Add approval workflow
5. Integrate with transaction log

**Phase 4: Cycle Counting & Reordering (Week 4-5)**

1. Add CycleCount models
2. Implement CycleCountService
3. Build cycle count UI
4. Add ReorderConfig model
5. Implement ReorderService
6. Build reorder UI

**First Spike:** "Test event sourcing performance with large transaction log"

- Insert 1M+ transactions
- Test reconstruction query performance
- Test transaction log query performance
- Evaluate partitioning strategies
- Choose optimal indexing

---

g grows too large (performance impact)

- **Solution:** Partition by date, archive old transactions, use indexed queries
- **Risk:** Concurrent PO receiving causing stock conflicts
  - **Solution:** Use database transactions with Serializable isolation
- **Risk:** Cycle count variances not investigated
  - **Solution:** Variance threshold alerts, require notes for large variances
- **Risk:** Automated reordering creating excess inventory
  - **Solution:** Review suggestions before auto-generation, adjust min/max levels

**Refactoring Needs:**

- Extract inventory update logic to InventoryService
- Add transaction support to all inventory operations
- Implement optimistic locking for concurrent updates
- Add background job scheduler for automated tasks

---

### ⚡ Next Move

**Phase 1: Purchase Orders & Transaction Log (Week 1-2) - CRITICAL**

1. Add database schema (Supplier, PurchaseOrder, InventoryTransaction)
2. Implement PurchaseOrderService and InventoryTransactionService
3. Build PO creation and receiving UI
4. Add inventory updates with transaction logging
5. Implement batch/lot tracking

**Phase 2: Stock Adjustments (Week 2-3)**

1. Add StockAdjustment models
2. Implement StockAdjustmentService with approval
3. Build adjustment UI
4. Integrate with transaction log
5. Add adjustment reports

**Phase 3: Cycle Counting (Week 3-4)**

1. Add CycleCount models
2. Implement CycleCountService
3. Build count scheduling and execution UI
4. Add variance detection and auto-adjustments
5. Build accuracy metrics

**Phase 4: Automated Reordering (Week 4-5)**

1. Add ReorderConfig model
2. Implement ReorderService
3. Build reorder configuration UI
4. Add low stock detection
5. Implement auto-PO generation
6. Add background job scheduler

**First Spike:** "Validate event sourcing performance with large transaction volumes"

- Test transaction log with 1M+ records
- Measure query performance for history and reconstruction
- Optimize indexes if needed

---

## 📝 API Endpoints

### Purchase Order Router

```typescript
export const purchaseOrderRouter = os.router({
  // PO Creation & Management
  createPurchaseOrder: os
    .input(createPurchaseOrderSchema)
    .output(purchaseOrderSchema)
    .handler(...),

  getPurchaseOrderById: os
    .input(z.object({ id: z.string() }))
    .output(purchaseOrderSchema.nullable())
    .handler(...),

  getPurchaseOrdersByBranch: os
    .input(getPurchaseOrdersByBranchSchema)
    .output(z.array(purchaseOrderSchema))
    .handler(...),

  submitForApproval: os
    .input(z.object({ poId: z.string() }))
    .output(purchaseOrderSchema)
    .handler(...),

  approvePurchaseOrder: os
    .input(approvePurchaseOrderSchema)
    .output(purchaseOrderSchema)
    .handler(...),

  markAsOrdered: os
    .input(z.object({ poId: z.string() }))
    .output(purchaseOrderSchema)
    .handler(...),

  // Receiving
  receivePurchaseOrder: os
    .input(receivePurchaseOrderSchema)
    .output(poReceiptSchema)
    .handler(...),

  getPendingPurchaseOrders: os
    .input(z.object({ branchId: z.string().nullable() }))
    .output(z.array(purchaseOrderSchema))
    .handler(...),

  // Supplier Management
  createSupplier: os
    .input(createSupplierSchema)
    .output(supplierSchema)
    .handler(...),

  getSuppliers: os
    .input(z.object({ isActive: z.boolean().nullable() }))
    .output(z.array(supplierSchema))
    .handler(...),

  updateSupplierProduct: os
    .input(updateSupplierProductSchema)
    .output(supplierProductSchema)
    .handler(...),
});
```

---

### Inventory Router

```typescript
export const inventoryRouter = os.router({
  // Stock Adjustments
  createStockAdjustment: os
    .input(createStockAdjustmentSchema)
    .output(stockAdjustmentSchema)
    .handler(...),

  approveStockAdjustment: os
    .input(approveStockAdjustmentSchema)
    .output(stockAdjustmentSchema)
    .handler(...),

  rejectStockAdjustment: os
    .input(rejectStockAdjustmentSchema)
    .output(stockAdjustmentSchema)
    .handler(...),

  getPendingAdjustments: os
    .input(z.object({ branchId: z.string().nullable() }))
    .output(z.array(stockAdjustmentSchema))
    .handler(...),

  getAdjustmentHistory: os
    .input(getAdjustmentHistorySchema)
    .output(z.array(stockAdjustmentSchema))
    .handler(...),

  // Transaction Log
  getTransactionHistory: os
    .input(getTransactionHistorySchema)
    .output(z.array(inventoryTransactionSchema))
    .handler(...),

  getTransactionsByType: os
    .input(getTransactionsByTypeSchema)
    .output(z.array(inventoryTransactionSchema))
    .handler(...),

  reconstructInventoryAtTime: os
    .input(reconstructInventorySchema)
    .output(z.number())
    .handler(...),

  getInventoryMovementReport: os
    .input(inventoryMovementReportSchema)
    .output(inventoryMovementReportOutputSchema)
    .handler(...),
});
```

---

### Cycle Count Router

```typescript
export const cycleCountRouter = os.router({
  // Scheduling
  scheduleCycleCount: os
    .input(scheduleCycleCountSchema)
    .output(cycleCountSchema)
    .handler(...),

  getScheduledCounts: os
    .input(z.object({ branchId: z.string().nullable() }))
    .output(z.array(cycleCountSchema))
    .handler(...),

  // Execution
  startCycleCount: os
    .input(startCycleCountSchema)
    .output(cycleCountSchema)
    .handler(...),

  updateCountItem: os
    .input(updateCountItemSchema)
    .output(cycleCountItemSchema)
    .handler(...),

  completeCycleCount: os
    .input(completeCycleCountSchema)
    .output(cycleCountSchema)
    .handler(...),

  getCycleCountById: os
    .input(z.object({ id: z.string() }))
    .output(cycleCountSchema.nullable())
    .handler(...),

  // Metrics
  getCountAccuracyMetrics: os
    .input(countAccuracyMetricsSchema)
    .output(countAccuracyMetricsOutputSchema)
    .handler(...),
});
```

---

### Reorder Router

```typescript
export const reorderRouter = os.router({
  // Configuration
  setReorderConfig: os
    .input(setReorderConfigSchema)
    .output(reorderConfigSchema)
    .handler(...),

  getReorderConfig: os
    .input(z.object({ branchId: z.string(), productId: z.string() }))
    .output(reorderConfigSchema.nullable())
    .handler(...),

  // Suggestions
  getReorderSuggestions: os
    .input(z.object({ branchId: z.string() }))
    .output(z.array(reorderSuggestionSchema))
    .handler(...),

  generateReorderPurchaseOrders: os
    .input(generateReorderPOsSchema)
    .output(z.array(purchaseOrderSchema))
    .handler(...),

  // Background Job (admin only)
  runAutomatedReordering: os
    .input(z.object({}))
    .output(z.object({ message: z.string() }))
    .handler(...),
});
```

---

## 🧪 Testing Strategy

### Unit Tests

**PurchaseOrderService:**

- ✅ Create PO with multiple items
- ✅ Generate unique PO numbers
- ✅ Calculate totals correctly
- ✅ Submit for approval
- ✅ Approve/reject PO
- ✅ Receive full shipment
- ✅ Receive partial shipment
- ✅ Update inventory on receipt
- ✅ Create batches on receipt
- ✅ Handle missing PO items

**StockAdjustmentService:**

- ✅ Create adjustment with reason codes
- ✅ Auto-approve small increases
- ✅ Require approval for decreases
- ✅ Apply adjustment to inventory
- ✅ Update batch quantities
- ✅ Prevent negative stock
- ✅ Log transactions
- ✅ Generate adjustment numbers

**CycleCountService:**

- ✅ Schedule full count
- ✅ Schedule ABC count (top 20% by value)
- ✅ Schedule random count (10% sample)
- ✅ Start count
- ✅ Update count items
- ✅ Detect variances
- ✅ Create adjustments for variances
- ✅ Calculate accuracy metrics

**ReorderService:**

- ✅ Set reorder configuration
- ✅ Detect products below reorder point
- ✅ Calculate suggested quantities
- ✅ Generate POs by supplier
- ✅ Sort suggestions by urgency
- ✅ Calculate expected delivery dates

**InventoryTransactionService:**

- ✅ Log transaction with all fields
- ✅ Get transaction history
- ✅ Get transactions by type
- ✅ Reconstruct inventory at point in time
- ✅ Generate movement report

---

### Integration Tests

**Purchase Order Workflow:**

- ✅ Create PO → Submit → Approve → Order → Receive → Complete
- ✅ Partial receiving over multiple shipments
- ✅ Inventory updates are atomic
- ✅ Batch creation on receipt
- ✅ Transaction log entries created
- ✅ Events emitted at each stage

**Stock Adjustment Workflow:**

- ✅ Create adjustment → Approve → Apply to inventory
- ✅ Adjustment requires approval based on rules
- ✅ Inventory updated correctly
- ✅ Transaction log entries created
- ✅ Audit log entries created

**Cycle Count Workflow:**

- ✅ Schedule count → Start → Count items → Complete
- ✅ Variances create adjustments
- ✅ Adjustments update inventory
- ✅ Accuracy metrics calculated

**Automated Reordering:**

- ✅ Low stock detected
- ✅ Reorder suggestions generated
- ✅ POs created automatically
- ✅ POs grouped by supplier
- ✅ Background job runs successfully

---

### E2E Tests

**Receiving Clerk Flow:**

1. View pending POs
2. Select PO to receive
3. Scan/enter received quantities
4. Enter batch numbers and expiry dates
5. Submit receipt
6. Verify inventory updated
7. Print receiving report

**Manager Approval Flow:**

1. View pending adjustments
2. Review adjustment details
3. Approve or reject with reason
4. Verify inventory updated (if approved)
5. View audit log

**Inventory Clerk Flow:**

1. Perform cycle count
2. Enter counted quantities
3. Review variances
4. Complete count
5. Verify adjustments created
6. View accuracy metrics

---

### Performance Tests

- ✅ Transaction log with 1M+ records
- ✅ Reconstruct inventory at time (should be <1s)
- ✅ Movement report for 1000+ products (should be <5s)
- ✅ Concurrent PO receiving (10 users)
- ✅ Automated reordering for 100+ branches

---

## 📚 Documentation Needs

1. **User Guide:**
   - How to create and receive purchase orders
   - How to perform stock adjustments
   - How to execute cycle counts
   - How to configure automated reordering

2. **API Documentation:**
   - Purchase order endpoints and schemas
   - Inventory endpoints and schemas
   - Cycle count endpoints and schemas
   - Reorder endpoints and schemas

3. **Admin Guide:**
   - Setting up suppliers
   - Configuring approval workflows
   - Scheduling cycle counts
   - Configuring reorder points
   - Running background jobs

4. **Troubleshooting:**
   - PO receiving errors
   - Adjustment approval issues
   - Cycle count variance investigation
   - Reorder configuration problems
   - Transaction log queries

---

## ✅ Success Metrics

### Purchase Orders

- PO approval time (target: <24 hours)
- Receiving accuracy (target: >99%)
- Average time from order to receipt (target: <7 days)
- PO completion rate (target: >95%)
- Supplier on-time delivery rate (target: >90%)

### Stock Adjustments

- Adjustment approval time (target: <4 hours)
- Adjustment frequency (target: <5 per week per branch)
- Adjustment accuracy (target: >98%)
- Reason code distribution (monitor for patterns)

### Cycle Counting

- Count accuracy rate (target: >98%)
- Average variance per count (target: <2%)
- Count completion time (target: <2 hours for full count)
- Counts per month (target: 4 full counts, 12 ABC counts)
- Variance investigation rate (target: 100% for >5% variance)

### Automated Reordering

- Stock-out incidents (target: <5 per month)
- Excess inventory reduction (target: 20% reduction in 6 months)
- Reorder accuracy (target: >90% of suggestions are valid)
- Auto-PO success rate (target: >85% approved without changes)
- Average stock level (target: between min and max 90% of time)

### Inventory Accuracy

- Overall inventory accuracy (target: >98%)
- Transaction log completeness (target: 100%)
- Audit trail compliance (target: 100%)
- Inventory turnover rate (target: 6-8x per year)

---

## 🔮 Future Enhancements

1. **Advanced Forecasting:**
   - ML-based demand prediction
   - Seasonal adjustment algorithms
   - Trend analysis and alerts
   - Safety stock optimization

2. **Supplier Integration:**
   - Electronic PO submission (EDI)
   - Real-time order tracking
   - Automated invoice matching
   - Supplier performance scoring

3. **Mobile App:**
   - Barcode scanning for receiving
   - Mobile cycle counting
   - Photo evidence for adjustments
   - Push notifications for approvals

4. **Advanced Analytics:**
   - Inventory aging analysis
   - Dead stock identification
   - ABC/XYZ analysis
   - Carrying cost calculation
   - Reorder point optimization

5. **Multi-Warehouse:**
   - Cross-warehouse transfers
   - Central purchasing with distribution
   - Warehouse-specific reorder points
   - Load balancing across warehouses

6. **Consignment Inventory:**
   - Track consignment stock separately
   - Automatic billing on sale
   - Consignment reconciliation
   - Supplier consignment reports

7. **Blockchain Audit Trail:**
   - Immutable transaction log on blockchain
   - Cryptographic proof of inventory changes
   - Regulatory compliance (FDA, DEA)
   - Tamper-proof audit trail

8. **Quality Control:**
   - Inspection workflow on receipt
   - Quality hold status
   - Quarantine management
   - Certificate of analysis tracking

---

_Document created: 2026-03-16_
_Last updated: 2026-03-16_
_Status: Design Complete - Ready for Implementation_
