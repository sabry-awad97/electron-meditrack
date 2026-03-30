# Inter-Branch Inventory Transfer System

## 🧠 Feature Design: Store Transfers Between Branches

### [UNDERSTAND]

**Framing:** Implement inventory transfer workflow between branches with in-transit tracking, approval workflows, and automatic inventory reconciliation while maintaining audit trails and FEFO compliance.

**Affected Layers:**

- Database schema (new TransferOrder, TransferItem models)
- Services (TransferService, InventoryService updates)
- API routers (transferRouter)
- UI (transfer creation, receiving, tracking screens)

**Creative Constraint:** Must work offline-first (SQLite), handle partial receives, maintain batch/lot integrity, and support both immediate and scheduled transfers.

---

### [ANALYZE]

**Approach:** Technical Lens Matrix + Jobs-to-be-Done (manager/pharmacist/inventory clerk perspectives)

**Assumptions:**

- Transfers are between branches in same organization (not external)
- Source branch must have sufficient stock before transfer
- Receiving branch must confirm receipt (two-step process)
- Batch/lot tracking must be preserved across transfers
- Offline branches can create transfers, sync when online

**Dependencies:**

- Requires `BranchInventory` model (already exists)
- Depends on `ProductBatch` tracking (already exists)
- Needs audit logging via `EventBus` (already exists)
- May need user authentication for approval workflows

---

## [STRATEGIZE] - Implementation Design

### 📊 Database Schema

#### New Models

```prisma
/// Transfer order between branches
model TransferOrder {
  id                String              @id @default(uuid())
  transferNumber    String              @unique // XFER-SRCCODE-DSTCODE-YYYYMMDD-XXX
  sourceBranchId    String
  destinationBranchId String
  status            TransferStatus      @default(PENDING)
  requestedBy       String              // User ID who created transfer
  requestedByName   String
  approvedBy        String?
  approvedByName    String?
  approvedAt        DateTime?
  shippedBy         String?
  shippedByName     String?
  shippedAt         DateTime?
  receivedBy        String?
  receivedByName    String?
  receivedAt        DateTime?
  cancelledBy       String?
  cancelledByName   String?
  cancelledAt       DateTime?
  cancelReason      String?
  notes             String?
  priority          Priority            @default(MEDIUM)
  scheduledDate     DateTime?           // For scheduled transfers
  estimatedArrival  DateTime?
  createdAt         DateTime            @default(now())
  updatedAt         DateTime            @updatedAt

  // Relations
  sourceBranch      Branch              @relation("sourceTransfers", fields: [sourceBranchId], references: [id])
  destinationBranch Branch              @relation("destinationTransfers", fields: [destinationBranchId], references: [id])
  items             TransferItem[]

  @@index([sourceBranchId])
  @@index([destinationBranchId])
  @@index([status])
  @@index([transferNumber])
  @@index([scheduledDate])
  @@index([createdAt])
}

/// Transfer order line item
model TransferItem {
  id                String         @id @default(uuid())
  transferOrderId   String
  productId         String
  batchId           String?
  requestedQuantity Int            // Quantity in base units
  shippedQuantity   Int?           // Actual shipped (may differ)
  receivedQuantity  Int?           // Actual received (may differ)
  damageQuantity    Int?           // Damaged in transit
  notes             String?
  createdAt         DateTime       @default(now())
  updatedAt         DateTime       @updatedAt

  // Relations
  transferOrder     TransferOrder  @relation(fields: [transferOrderId], references: [id], onDelete: Cascade)
  product           Product        @relation(fields: [productId], references: [id])
  batch             ProductBatch?  @relation(fields: [batchId], references: [id])

  @@index([transferOrderId])
  @@index([productId])
  @@index([batchId])
}

/// Transfer status enum
enum TransferStatus {
  DRAFT           // Created but not submitted
  PENDING         // Awaiting approval
  APPROVED        // Approved, ready to ship
  IN_TRANSIT      // Shipped, not yet received
  PARTIALLY_RECEIVED // Some items received
  RECEIVED        // Fully received
  CANCELLED       // Cancelled before completion
  REJECTED        // Approval rejected
}
```

#### Schema Updates

```prisma
// Add to Branch model
model Branch {
  // ... existing fields

  // Relations
  outgoingTransfers TransferOrder[] @relation("sourceTransfers")
  incomingTransfers TransferOrder[] @relation("destinationTransfers")
}

// Add to Product model
model Product {
  // ... existing fields

  // Relations
  transferItems TransferItem[]
}

// Add to ProductBatch model
model ProductBatch {
  // ... existing fields

  // Relations
  transferItems TransferItem[]
}
```

---

### 🏗️ Service Layer Architecture

#### TransferService

```typescript
/**
 * TransferService
 * Handles inter-branch inventory transfers with state machine workflow
 */
export class TransferService {
  // ============================================================================
  // CREATION & DRAFTS
  // ============================================================================

  /**
   * Create a new transfer order (DRAFT status)
   */
  async createTransferOrder(
    input: CreateTransferOrderInput,
  ): Promise<TransferOrder>;

  /**
   * Add items to draft transfer
   */
  async addTransferItem(
    transferId: string,
    item: AddTransferItemInput,
  ): Promise<TransferItem>;

  /**
   * Update transfer item quantity
   */
  async updateTransferItem(
    itemId: string,
    quantity: number,
  ): Promise<TransferItem>;

  /**
   * Remove item from draft transfer
   */
  async removeTransferItem(itemId: string): Promise<void>;

  // ============================================================================
  // WORKFLOW STATE TRANSITIONS
  // ============================================================================

  /**
   * Submit transfer for approval (DRAFT → PENDING)
   * Validates stock availability at source branch
   */
  async submitTransfer(transferId: string): Promise<TransferOrder>;

  /**
   * Approve transfer (PENDING → APPROVED)
   * Reserves stock at source branch
   */
  async approveTransfer(
    transferId: string,
    approvedBy: string,
    approvedByName: string,
  ): Promise<TransferOrder>;

  /**
   * Reject transfer (PENDING → REJECTED)
   */
  async rejectTransfer(
    transferId: string,
    rejectedBy: string,
    reason: string,
  ): Promise<TransferOrder>;

  /**
   * Ship transfer (APPROVED → IN_TRANSIT)
   * Deducts stock from source branch
   */
  async shipTransfer(
    transferId: string,
    shippedBy: string,
    shippedByName: string,
    actualQuantities: Map<string, number>, // itemId → shipped quantity
  ): Promise<TransferOrder>;

  /**
   * Receive transfer (IN_TRANSIT → RECEIVED)
   * Adds stock to destination branch
   * Supports partial receives
   */
  async receiveTransfer(
    transferId: string,
    receivedBy: string,
    receivedByName: string,
    actualQuantities: Map<string, number>, // itemId → received quantity
    damageQuantities: Map<string, number>, // itemId → damaged quantity
  ): Promise<TransferOrder>;

  /**
   * Cancel transfer (any status → CANCELLED)
   * Reverses stock reservations if applicable
   */
  async cancelTransfer(
    transferId: string,
    cancelledBy: string,
    reason: string,
  ): Promise<TransferOrder>;

  // ============================================================================
  // QUERIES
  // ============================================================================

  /**
   * Get transfer by ID
   */
  async getTransferById(id: string): Promise<TransferOrder | null>;

  /**
   * Get transfers for a branch (incoming or outgoing)
   */
  async getTransfersByBranch(
    branchId: string,
    direction: "incoming" | "outgoing" | "all",
    filters?: TransferFilters,
  ): Promise<TransferOrder[]>;

  /**
   * Get in-transit transfers (for tracking)
   */
  async getInTransitTransfers(branchId?: string): Promise<TransferOrder[]>;

  /**
   * Get pending approvals
   */
  async getPendingApprovals(branchId?: string): Promise<TransferOrder[]>;

  /**
   * Search transfers
   */
  async searchTransfers(params: TransferSearchParams): Promise<TransferOrder[]>;

  // ============================================================================
  // VALIDATION & BUSINESS LOGIC
  // ============================================================================

  /**
   * Validate stock availability at source branch
   */
  private async validateStockAvailability(
    branchId: string,
    items: TransferItem[],
  ): Promise<ValidationResult>;

  /**
   * Reserve stock for approved transfer
   */
  private async reserveStock(transferId: string): Promise<void>;

  /**
   * Release reserved stock (on cancellation)
   */
  private async releaseReservedStock(transferId: string): Promise<void>;

  /**
   * Update branch inventory on ship
   */
  private async deductSourceInventory(
    branchId: string,
    items: TransferItem[],
  ): Promise<void>;

  /**
   * Update branch inventory on receive
   */
  private async addDestinationInventory(
    branchId: string,
    items: TransferItem[],
  ): Promise<void>;

  /**
   * Generate transfer number
   */
  private generateTransferNumber(
    sourceBranchCode: string,
    destBranchCode: string,
  ): string;

  /**
   * Emit transfer events for audit trail
   */
  private emitTransferEvent(
    event: TransferEvent,
    transferId: string,
    userId: string,
  ): void;
}
```

---

### 🎨 UI/UX Design

#### User Flows

**1. Create Transfer (Source Branch)**

```
Manager/Inventory Clerk Flow:
1. Navigate to "Transfers" → "Create Transfer"
2. Select destination branch
3. Add products (search by name/SKU/barcode)
4. Select batch/lot for each product
5. Enter quantity (with unit conversion)
6. Set priority (HIGH/MEDIUM/LOW)
7. Add notes
8. Save as DRAFT or Submit for approval
```

**2. Approve Transfer (Manager)**

```
Manager Flow:
1. Navigate to "Transfers" → "Pending Approvals"
2. Review transfer details
3. Verify stock availability
4. Approve or Reject with reason
5. System reserves stock on approval
```

**3. Ship Transfer (Source Branch)**

```
Warehouse/Pharmacist Flow:
1. Navigate to "Transfers" → "Ready to Ship"
2. Select transfer
3. Scan/verify items
4. Enter actual shipped quantities (if different)
5. Mark as shipped
6. System deducts inventory
7. Print packing slip
```

**4. Receive Transfer (Destination Branch)**

```
Receiving Clerk Flow:
1. Navigate to "Transfers" → "In Transit"
2. Select incoming transfer
3. Scan/verify received items
4. Enter actual received quantities
5. Report any damaged items
6. Mark as received
7. System adds inventory
8. Print receiving report
```

#### Screen Mockups

**Transfer List Screen**

- Tabs: All | Outgoing | Incoming | Pending Approval | In Transit
- Filters: Date range, status, branch, priority
- Columns: Transfer #, Date, Source, Destination, Items, Status, Actions
- Actions: View, Edit (if DRAFT), Cancel, Approve, Ship, Receive

**Create/Edit Transfer Screen**

- Branch selector (destination)
- Product search with autocomplete
- Transfer items table:
  - Product name, SKU, Batch, Expiry, Available stock, Quantity, Unit, Actions
- Priority selector
- Scheduled date picker (optional)
- Notes textarea
- Actions: Save Draft, Submit for Approval, Cancel

**Receive Transfer Screen**

- Transfer details (read-only)
- Items table with receive columns:
  - Product, Batch, Shipped Qty, Received Qty (editable), Damaged Qty (editable), Notes
- Barcode scanner integration
- Actions: Confirm Receipt, Report Issue, Cancel

---

### 🔐 Security & Permissions

#### Role-Based Access

```typescript
enum TransferPermission {
  CREATE_TRANSFER = "transfer:create",
  APPROVE_TRANSFER = "transfer:approve",
  SHIP_TRANSFER = "transfer:ship",
  RECEIVE_TRANSFER = "transfer:receive",
  CANCEL_TRANSFER = "transfer:cancel",
  VIEW_ALL_TRANSFERS = "transfer:view_all",
  VIEW_BRANCH_TRANSFERS = "transfer:view_branch",
}

// Role assignments
const rolePermissions = {
  INVENTORY_CLERK: [
    "transfer:create",
    "transfer:ship",
    "transfer:receive",
    "transfer:view_branch",
  ],
  PHARMACIST: [
    "transfer:create",
    "transfer:ship",
    "transfer:receive",
    "transfer:view_branch",
  ],
  MANAGER: [
    "transfer:create",
    "transfer:approve",
    "transfer:ship",
    "transfer:receive",
    "transfer:cancel",
    "transfer:view_all",
  ],
  ADMIN: ["transfer:*"], // All permissions
};
```

---

### 📊 Reporting & Analytics

#### Transfer Reports

1. **Transfer Summary Report**
   - Total transfers by status
   - Average transfer time (created → received)
   - Most transferred products
   - Transfer volume by branch pair

2. **In-Transit Report**
   - All items currently in transit
   - Expected arrival dates
   - Overdue transfers

3. **Discrepancy Report**
   - Shipped vs received quantity differences
   - Damaged items
   - Missing items

4. **Transfer Audit Log**
   - All state transitions
   - Who approved/shipped/received
   - Timestamps for compliance

---

### ⚡ Advanced Features

#### 1. Automatic Rebalancing

```typescript
/**
 * Suggest transfers to rebalance inventory across branches
 * Based on stock levels, sales velocity, and reorder points
 */
async suggestRebalancing(): Promise<TransferSuggestion[]>
```

#### 2. Scheduled Transfers

```typescript
/**
 * Create recurring transfers (e.g., weekly stock replenishment)
 */
async createRecurringTransfer(
  schedule: CronExpression,
  template: TransferTemplate
): Promise<RecurringTransfer>
```

#### 3. Batch Transfer from PO

```typescript
/**
 * Create transfer directly from purchase order
 * When HQ receives shipment, auto-distribute to branches
 */
async createTransferFromPO(
  poId: string,
  distribution: Map<string, number> // branchId → quantity
): Promise<TransferOrder[]>
```

#### 4. Emergency Transfer

```typescript
/**
 * Fast-track transfer for urgent needs
 * Bypasses approval, immediate stock reservation
 */
async createEmergencyTransfer(
  input: EmergencyTransferInput,
  requestedBy: string
): Promise<TransferOrder>
```

#### 5. Transfer Cost Tracking

```typescript
/**
 * Track transfer costs (shipping, handling, insurance)
 * For internal cost allocation
 */
interface TransferCost {
  shippingCost: number;
  handlingCost: number;
  insuranceCost: number;
  totalCost: number;
}
```

---

## [EXECUTE] - Implementation Plan

### ✨ Top Picks (Confidence-Weighted)

#### 1. Core Transfer Workflow (MUST HAVE)

**Confidence: 95%**

**Why it stands out:** Foundation for all transfer operations, proven state machine pattern

**Key assumptions:**

- Two-step process (ship → receive) is acceptable
- Managers approve all transfers
- Stock validation happens at submission time

**What would change this:**

- If auto-approval is needed for certain branch pairs
- If partial receives are too complex initially

**Alternative if <80%:** Start with simpler one-step transfer (immediate, no approval)

**Implementation:**

1. Add database schema (TransferOrder, TransferItem, TransferStatus enum)
2. Implement TransferService with state machine
3. Create transferRouter with oRPC endpoints
4. Build basic UI (create, list, receive)
5. Add inventory update logic
6. Implement audit logging

**First PR:** "feat: Add transfer order schema and basic service"

---

#### 2. Batch/Lot Preservation (MUST HAVE)

**Confidence: 90%**

**Why it stands out:** Critical for pharmacy compliance (expiry tracking, recalls)

**Key assumptions:**

- Batches are tracked at product level (already exists)
- FEFO logic applies to transfers
- Batch integrity maintained across branches

**What would change this:**

- If batches can be split/merged during transfer
- If batch numbers differ by branch

**Alternative if <80%:** Transfer without batch tracking initially, add later

**Implementation:**

1. Add batchId to TransferItem
2. Validate batch availability at source
3. Preserve batch association at destination
4. Update batch quantity on ship/receive
5. Add batch selection UI in transfer creation

**First PR:** "feat: Add batch tracking to transfers"

---

#### 3. Approval Workflow (SHOULD HAVE)

**Confidence: 85%**

**Why it stands out:** Prevents unauthorized transfers, adds accountability

**Key assumptions:**

- Managers approve all transfers
- Approval is branch-specific (source branch manager)
- No multi-level approval needed

**What would change this:**

- If approval rules vary by product value/quantity
- If both source and destination must approve
- If auto-approval is needed for trusted branch pairs

**Alternative if <80%:** Skip approval initially, add later as permission check

**Implementation:**

1. Add approval fields to TransferOrder
2. Implement approveTransfer/rejectTransfer methods
3. Add permission checks
4. Build approval UI (pending list, approve/reject actions)
5. Send notifications on approval/rejection

**First PR:** "feat: Add transfer approval workflow"

---

### 📊 Impact Assessment

**Affected Areas:**

- Database: New tables (TransferOrder, TransferItem), enum (TransferStatus)
- Services: New TransferService, updates to InventoryService
- API: New transferRouter
- UI: New transfer screens (create, list, receive, approve)
- State: New Zustand store for transfer state (optional)

**New Extension Points:**

- Transfer event hooks (onCreate, onApprove, onShip, onReceive)
- Custom approval rules engine
- Transfer cost allocation
- Automated rebalancing suggestions

**Risks & Solutions:**

- **Risk:** Concurrent transfers depleting same stock
  - **Solution:** Use database transactions, optimistic locking
- **Risk:** Offline branches creating conflicting transfers
  - **Solution:** Sync conflict resolution, last-write-wins with notification
- **Risk:** Lost/damaged items in transit
  - **Solution:** Damage tracking, insurance claims, variance reports

**Refactoring Needs:**

- Extract inventory update logic to separate InventoryService method
- Add transaction support to database service
- Implement event sourcing for audit trail

---

### ⚡ Next Move

**Phase 1: MVP (Week 1-2)**

1. Add database schema
2. Implement core TransferService (create, ship, receive)
3. Build basic transfer router
4. Create simple UI (create transfer, receive transfer)
5. Add inventory updates

**Phase 2: Workflow (Week 3)**

1. Add approval workflow
2. Implement status tracking
3. Build approval UI
4. Add notifications

**Phase 3: Polish (Week 4)**

1. Add batch/lot tracking
2. Implement discrepancy handling
3. Build reports
4. Add barcode scanning

**First Spike:** "Validate stock reservation strategy with concurrent transfers"

- Test optimistic locking vs pessimistic locking
- Measure performance impact
- Choose approach based on results

---

## 📝 API Endpoints

### Transfer Router

```typescript
export const transferRouter = os.router({
  // Create & manage drafts
  createTransfer: os.input(createTransferSchema).output(transferOrderSchema).handler(...),
  addItem: os.input(addTransferItemSchema).output(transferItemSchema).handler(...),
  updateItem: os.input(updateTransferItemSchema).output(transferItemSchema).handler(...),
  removeItem: os.input(z.object({ itemId: z.string() })).handler(...),

  // Workflow transitions
  submitTransfer: os.input(z.object({ transferId: z.string() })).output(transferOrderSchema).handler(...),
  approveTransfer: os.input(approveTransferSchema).output(transferOrderSchema).handler(...),
  rejectTransfer: os.input(rejectTransferSchema).output(transferOrderSchema).handler(...),
  shipTransfer: os.input(shipTransferSchema).output(transferOrderSchema).handler(...),
  receiveTransfer: os.input(receiveTransferSchema).output(transferOrderSchema).handler(...),
  cancelTransfer: os.input(cancelTransferSchema).output(transferOrderSchema).handler(...),

  // Queries
  getTransferById: os.input(z.object({ id: z.string() })).output(transferOrderSchema.nullable()).handler(...),
  getTransfersByBranch: os.input(getTransfersByBranchSchema).output(z.array(transferOrderSchema)).handler(...),
  getInTransitTransfers: os.input(z.object({ branchId: z.string().nullable() })).output(z.array(transferOrderSchema)).handler(...),
  getPendingApprovals: os.input(z.object({ branchId: z.string().nullable() })).output(z.array(transferOrderSchema)).handler(...),
  searchTransfers: os.input(transferSearchSchema).output(z.array(transferOrderSchema)).handler(...),

  // Reports
  getTransferSummary: os.input(transferSummaryParamsSchema).output(transferSummarySchema).handler(...),
  getDiscrepancyReport: os.input(discrepancyReportParamsSchema).output(z.array(discrepancySchema)).handler(...),
});
```

---

## 🧪 Testing Strategy

### Unit Tests

- TransferService state transitions
- Stock validation logic
- Transfer number generation
- Inventory update calculations

### Integration Tests

- End-to-end transfer workflow
- Concurrent transfer handling
- Offline sync scenarios
- Batch integrity across transfers

### E2E Tests

- Create → Approve → Ship → Receive flow
- Partial receive handling
- Cancellation at different stages
- Permission enforcement

---

## 📚 Documentation Needs

1. **User Guide:** How to create, approve, and receive transfers
2. **API Documentation:** Transfer router endpoints and schemas
3. **Admin Guide:** Setting up approval workflows and permissions
4. **Troubleshooting:** Common issues (stock discrepancies, sync conflicts)

---

## ✅ Success Metrics

- Transfer completion time (created → received)
- Transfer accuracy (shipped vs received match rate)
- Stock discrepancy rate
- User adoption (transfers per week)
- Time saved vs manual processes

---

## 🔮 Future Enhancements

1. **Mobile App:** Scan and receive transfers on mobile device
2. **Route Optimization:** Suggest optimal transfer routes for multi-branch
3. **Predictive Transfers:** ML-based stock rebalancing suggestions
4. **Integration:** Connect with shipping carriers for tracking
5. **Blockchain:** Immutable transfer audit trail for compliance

---

_Document created: 2026-03-16_
_Last updated: 2026-03-16_
_Status: Design Complete - Ready for Implementation_
