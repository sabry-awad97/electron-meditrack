import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { UserHeldTransactionsDrawer } from "../UserHeldTransactionsDrawer";
import type { HeldTransaction } from "@meditrack/schema";

// Mock the useUserHeldTransactions hook (system boundary - API calls)
const mockUseUserHeldTransactions = vi.fn();

vi.mock("@meditrack/hooks", () => ({
  useUserHeldTransactions: () => mockUseUserHeldTransactions(),
}));

/**
 * UserHeldTransactionsDrawer Component Tests
 *
 * These tests verify the drawer's observable behavior through its public interface.
 * We mock the useUserHeldTransactions hook (system boundary) and test how the component
 * responds to different data states.
 *
 * Focus: WHAT the drawer does, not HOW it does it.
 */

describe("UserHeldTransactionsDrawer", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    vi.clearAllMocks();
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  // Test 1: Renders correctly with header and username
  it("should render drawer with header and username", () => {
    // ARRANGE: Mock loading state
    mockUseUserHeldTransactions.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    // ACT: Render drawer in open state
    render(
      <UserHeldTransactionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Header and username should be visible
    expect(
      screen.getByText(/Held Transactions - testuser/i),
    ).toBeInTheDocument();
    expect(screen.getByText("@testuser")).toBeInTheDocument();
  });

  // Test 2: Empty state
  it("should show empty state when no held transactions", () => {
    // ARRANGE: Mock empty data
    mockUseUserHeldTransactions.mockReturnValue({
      data: {
        transactions: [],
        total: 0,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserHeldTransactionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Empty state message should be visible
    expect(
      screen.getByText(/No held transactions for this user/i),
    ).toBeInTheDocument();
  });

  // Test 3: Display transactions with correct columns
  it("should display transactions with correct columns (Transaction ID, Customer Name, Total Amount, Items Count, Held At)", () => {
    // ARRANGE: Mock data with transactions
    const mockTransactions = [
      {
        id: "txn-12345678-1234-1234-1234-123456789012",
        branchId: "branch-1",
        holdNumber: "HOLD-001",
        customerId: "customer-1",
        cashierId: "user-123",
        registerId: "register-1",
        taxRate: 0.08,
        additionalDiscountType: null,
        additionalDiscountValue: null,
        subtotal: 138.46,
        total: 150.5,
        itemCount: 2,
        status: "HELD",
        expiresAt: new Date("2024-12-31T23:59:59Z"),
        resumedAt: null,
        resumedBy: null,
        createdAt: new Date("2024-03-20T10:00:00Z"),
        updatedAt: new Date("2024-03-20T10:00:00Z"),
        orderLineItems: [
          {
            id: "item-1",
            heldTransactionId: "txn-12345678-1234-1234-1234-123456789012",
            productId: "prod-1",
            unitId: "unit-1",
            batchId: "batch-1",
            quantity: 2,
            unitQuantity: 1,
            unitPrice: 50.25,
            name: "Product A",
            sku: "SKU-A",
            price: 50.25,
            unitName: "Box",
            baseStock: 100,
            locationCode: "A1",
            companyName: "Company A",
            notes: null,
            batchNumber: "BATCH001",
            expiryDate: "2025-12-31",
            purchasePrice: 40,
            basePurchasePrice: 40,
            discountType: null,
            discountValue: null,
            priority: null,
            createdAt: new Date("2024-03-20T10:00:00Z"),
            updatedAt: new Date("2024-03-20T10:00:00Z"),
            product: null,
            batch: null,
            unit: null,
          },
          {
            id: "item-2",
            heldTransactionId: "txn-12345678-1234-1234-1234-123456789012",
            productId: "prod-2",
            unitId: "unit-2",
            batchId: "batch-2",
            quantity: 1,
            unitQuantity: 1,
            unitPrice: 50,
            name: "Product B",
            sku: "SKU-B",
            price: 50,
            unitName: "Unit",
            baseStock: 50,
            locationCode: "B1",
            companyName: "Company B",
            notes: null,
            batchNumber: "BATCH002",
            expiryDate: "2025-12-31",
            purchasePrice: 35,
            basePurchasePrice: 35,
            discountType: null,
            discountValue: null,
            priority: null,
            createdAt: new Date("2024-03-20T10:00:00Z"),
            updatedAt: new Date("2024-03-20T10:00:00Z"),
            product: null,
            batch: null,
            unit: null,
          },
        ],
        payments: [],
        customer: {
          id: "customer-1",
          name: "John Doe",
          email: "john@example.com",
          dateOfBirth: null,
          address: null,
          city: null,
          state: null,
          postalCode: null,
          notes: null,
          lastVisit: null,
          totalPurchases: 0,
          loyaltyPoints: 0,
          isActive: true,
          phoneNumbers: null,
        },
        cashier: {
          id: "user-123",
          employeeId: "EMP001",
          firstName: "Test",
          lastName: "User",
          email: "test@example.com",
          position: "Cashier",
          department: null,
          branchId: "branch-1",
          isActive: true,
          phoneNumbers: null,
        },
        branch: {
          id: "branch-1",
          code: "MAIN",
          name: "Main Store",
          address: null,
          city: null,
          state: null,
          country: null,
          postalCode: null,
          phone: null,
          email: null,
          taxRate: 0.08,
          isActive: true,
          isHeadquarters: true,
        },
      },
      {
        id: "txn-87654321-4321-4321-4321-210987654321",
        branchId: "branch-1",
        holdNumber: "HOLD-002",
        customerId: null,
        cashierId: "user-123",
        registerId: "register-1",
        taxRate: 0.08,
        additionalDiscountType: null,
        additionalDiscountValue: null,
        subtotal: 69.44,
        total: 75.0,
        itemCount: 1,
        status: "HELD",
        expiresAt: new Date("2024-12-31T23:59:59Z"),
        resumedAt: null,
        resumedBy: null,
        createdAt: new Date("2024-03-19T15:30:00Z"),
        updatedAt: new Date("2024-03-19T15:30:00Z"),
        orderLineItems: [
          {
            id: "item-3",
            heldTransactionId: "txn-87654321-4321-4321-4321-210987654321",
            productId: "prod-3",
            unitId: "unit-3",
            batchId: "batch-3",
            quantity: 3,
            unitQuantity: 1,
            unitPrice: 25,
            name: "Product C",
            sku: "SKU-C",
            price: 25,
            unitName: "Piece",
            baseStock: 200,
            locationCode: "C1",
            companyName: "Company C",
            notes: null,
            batchNumber: "BATCH003",
            expiryDate: "2025-12-31",
            purchasePrice: 20,
            basePurchasePrice: 20,
            discountType: null,
            discountValue: null,
            priority: null,
            createdAt: new Date("2024-03-19T15:30:00Z"),
            updatedAt: new Date("2024-03-19T15:30:00Z"),
            product: null,
            batch: null,
            unit: null,
          },
        ],
        payments: [],
        customer: null,
        cashier: {
          id: "user-123",
          employeeId: "EMP001",
          firstName: "Test",
          lastName: "User",
          email: "test@example.com",
          position: "Cashier",
          department: null,
          branchId: "branch-1",
          isActive: true,
          phoneNumbers: null,
        },
        branch: {
          id: "branch-1",
          code: "MAIN",
          name: "Main Store",
          address: null,
          city: null,
          state: null,
          country: null,
          postalCode: null,
          phone: null,
          email: null,
          taxRate: 0.08,
          isActive: true,
          isHeadquarters: true,
        },
      },
    ] as HeldTransaction[];

    mockUseUserHeldTransactions.mockReturnValue({
      data: {
        transactions: mockTransactions,
        total: 2,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserHeldTransactionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Table should show transactions with all columns
    // Transaction ID column (first 8 chars)
    expect(screen.getByText("txn-1234")).toBeInTheDocument();

    // Customer Name column
    expect(screen.getByText("John Doe")).toBeInTheDocument();

    // Items Count column - at least one transaction shows item count
    const itemCounts = screen.getAllByText("2");
    expect(itemCounts.length).toBeGreaterThan(0); // Badge + table cell

    // Verify table structure is rendered with column headers
    expect(screen.getByText(/transaction id/i)).toBeInTheDocument();
    expect(screen.getByText(/customer name/i)).toBeInTheDocument();
    expect(screen.getByText(/total amount/i)).toBeInTheDocument();
    expect(screen.getByText(/items count/i)).toBeInTheDocument();
    expect(screen.getByText(/held at/i)).toBeInTheDocument();
  });

  // Test 4: Clickable transaction IDs
  it("should make transaction IDs clickable", () => {
    // ARRANGE: Mock data with one transaction
    const mockTransactions: HeldTransaction[] = [
      {
        id: "txn-12345678-1234-1234-1234-123456789012",
        branchId: "branch-1",
        holdNumber: "HOLD-001",
        customerId: "customer-1",
        cashierId: "user-123",
        registerId: "register-1",
        taxRate: 0.08,
        additionalDiscountType: null,
        additionalDiscountValue: null,
        subtotal: 138.46,
        total: 150.5,
        itemCount: 1,
        status: "HELD",
        expiresAt: new Date("2024-12-31T23:59:59Z"),
        resumedAt: null,
        resumedBy: null,
        createdAt: new Date("2024-03-20T10:00:00Z"),
        updatedAt: new Date("2024-03-20T10:00:00Z"),
        orderLineItems: [
          {
            id: "item-1",
            heldTransactionId: "txn-12345678-1234-1234-1234-123456789012",
            productId: "prod-1",
            unitId: "unit-1",
            batchId: "batch-1",
            quantity: 2,
            unitQuantity: 1,
            unitPrice: 50.25,
            name: "Product A",
            sku: "SKU-A",
            price: 50.25,
            unitName: "Box",
            baseStock: 100,
            locationCode: "A1",
            companyName: "Company A",
            notes: null,
            batchNumber: "BATCH001",
            expiryDate: "2025-12-31",
            purchasePrice: 40,
            basePurchasePrice: 40,
            discountType: null,
            discountValue: null,
            priority: null,
            createdAt: new Date("2024-03-20T10:00:00Z"),
            updatedAt: new Date("2024-03-20T10:00:00Z"),
            product: null,
            batch: null,
            unit: null,
          },
        ],
        payments: [],
        customer: {
          id: "customer-1",
          name: "John Doe",
          email: "john@example.com",
          dateOfBirth: null,
          address: null,
          city: null,
          state: null,
          postalCode: null,
          notes: null,
          lastVisit: null,
          totalPurchases: 0,
          loyaltyPoints: 0,
          isActive: true,
          phoneNumbers: null,
        },
        cashier: {
          id: "user-123",
          employeeId: "EMP001",
          firstName: "Test",
          lastName: "User",
          email: "test@example.com",
          position: "Cashier",
          department: null,
          branchId: "branch-1",
          isActive: true,
          phoneNumbers: null,
        },
        branch: {
          id: "branch-1",
          code: "MAIN",
          name: "Main Store",
          address: null,
          city: null,
          state: null,
          country: null,
          postalCode: null,
          phone: null,
          email: null,
          taxRate: 0.08,
          isActive: true,
          isHeadquarters: true,
        },
      },
    ];

    mockUseUserHeldTransactions.mockReturnValue({
      data: {
        transactions: mockTransactions,
        total: 1,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserHeldTransactionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Transaction ID should be a clickable button
    const transactionIdButton = screen.getByText("txn-1234");
    expect(transactionIdButton.tagName).toBe("BUTTON");
  });

  // Test 5: Transaction count badge
  it("should display transaction count badge in header", () => {
    // ARRANGE: Mock data with 2 transactions
    const mockTransactions = [
      {
        id: "txn-1",
        branchId: "branch-1",
        holdNumber: "HOLD-001",
        customerId: null,
        cashierId: "user-123",
        registerId: "register-1",
        taxRate: 0.08,
        additionalDiscountType: null,
        additionalDiscountValue: null,
        subtotal: 92.59,
        total: 100,
        itemCount: 0,
        status: "HELD",
        expiresAt: new Date("2024-12-31T23:59:59Z"),
        resumedAt: null,
        resumedBy: null,
        createdAt: new Date("2024-03-20T10:00:00Z"),
        updatedAt: new Date("2024-03-20T10:00:00Z"),
        orderLineItems: [],
        payments: [],
        customer: null,
        cashier: {
          id: "user-123",
          employeeId: "EMP001",
          firstName: "Test",
          lastName: "User",
          email: "test@example.com",
          position: "Cashier",
          department: null,
          branchId: "branch-1",
          isActive: true,
          phoneNumbers: null,
        },
        branch: {
          id: "branch-1",
          code: "MAIN",
          name: "Main Store",
          address: null,
          city: null,
          state: null,
          country: null,
          postalCode: null,
          phone: null,
          email: null,
          taxRate: 0.08,
          isActive: true,
          isHeadquarters: true,
        },
      },
      {
        id: "txn-2",
        branchId: "branch-1",
        holdNumber: "HOLD-002",
        customerId: null,
        cashierId: "user-123",
        registerId: "register-1",
        taxRate: 0.08,
        additionalDiscountType: null,
        additionalDiscountValue: null,
        subtotal: 185.19,
        total: 200,
        itemCount: 0,
        status: "HELD",
        expiresAt: new Date("2024-12-31T23:59:59Z"),
        resumedAt: null,
        resumedBy: null,
        createdAt: new Date("2024-03-20T10:00:00Z"),
        updatedAt: new Date("2024-03-20T10:00:00Z"),
        orderLineItems: [],
        payments: [],
        customer: null,
        cashier: {
          id: "user-123",
          employeeId: "EMP001",
          firstName: "Test",
          lastName: "User",
          email: "test@example.com",
          position: "Cashier",
          department: null,
          branchId: "branch-1",
          isActive: true,
          phoneNumbers: null,
        },
        branch: {
          id: "branch-1",
          code: "MAIN",
          name: "Main Store",
          address: null,
          city: null,
          state: null,
          country: null,
          postalCode: null,
          phone: null,
          email: null,
          taxRate: 0.08,
          isActive: true,
          isHeadquarters: true,
        },
      },
    ] as HeldTransaction[];

    mockUseUserHeldTransactions.mockReturnValue({
      data: {
        transactions: mockTransactions,
        total: 2,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserHeldTransactionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Badge should show count of 2
    expect(screen.getByText("2")).toBeInTheDocument();
  });
});
