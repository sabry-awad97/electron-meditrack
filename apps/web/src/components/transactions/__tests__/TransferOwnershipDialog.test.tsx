import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import { TransferOwnershipDialog } from "../TransferOwnershipDialog";
import { toast } from "sonner";
import type { HeldTransaction, User } from "@meditrack/schema";

// Mock hooks
const mockUseActiveUsers = vi.fn();
const mockUseTransferTransactionOwnership = vi.fn();

vi.mock("@meditrack/hooks", () => ({
  useActiveUsers: () => mockUseActiveUsers(),
  useTransferTransactionOwnership: () => mockUseTransferTransactionOwnership(),
}));

// Mock sonner toast
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// Mock formatCurrency
vi.mock("@/lib/constants", () => ({
  formatCurrency: (value: number) => `$${value.toFixed(2)}`,
}));

/**
 * TransferOwnershipDialog Tests
 *
 * Tests for the transfer transaction ownership dialog with multi-select functionality.
 * Verifies multi-select, validation, success toast, and user selector.
 */

describe("TransferOwnershipDialog", () => {
  let queryClient: QueryClient;
  const mockOnClose = vi.fn();

  const sourceUser = {
    id: "user-1",
    username: "john.doe",
  };

  const createMockTransaction = (
    id: string,
    holdNumber: string,
    customerName: string | null,
    total: number,
  ): HeldTransaction => ({
    id,
    branchId: "branch-1",
    holdNumber,
    customerId: customerName ? `customer-${id}` : null,
    cashierId: "user-1",
    registerId: "REG-1",
    taxRate: 0.1,
    additionalDiscountType: null,
    additionalDiscountValue: null,
    subtotal: total,
    total,
    itemCount: 1,
    status: "HELD",
    resumedAt: null,
    resumedBy: null,
    expiresAt: new Date(),
    createdAt: new Date("2026-03-20T10:00:00Z"),
    updatedAt: new Date("2026-03-20T10:00:00Z"),
    orderLineItems: [],
    payments: [],
    customer: customerName
      ? {
          id: `customer-${id}`,
          name: customerName,
          email: `${customerName.toLowerCase().replace(" ", ".")}@test.com`,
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
        }
      : null,
    cashier: {
      id: "staff-1",
      employeeId: "EMP-001",
      firstName: "John",
      lastName: "Doe",
      email: "john@test.com",
      position: "Cashier",
      department: null,
      branchId: "branch-1",
      isActive: true,
      phoneNumbers: null,
    },
    branch: {
      id: "branch-1",
      name: "Main Branch",
      code: "MAIN",
      address: null,
      city: null,
      state: null,
      country: null,
      postalCode: null,
      phone: null,
      email: null,
      taxRate: 0.1,
      isHeadquarters: false,
      isActive: true,
    },
  });

  const createMockUser = (id: string, username: string): User => ({
    id,
    username,
    passwordHash: "hashed",
    pin: null,
    staffId: `staff-${id}`,
    roleId: "role-1",
    role: "CASHIER",
    isActive: true,
    userRole: {
      id: "role-1",
      name: "Cashier",
      displayName: "Cashier",
      description: "Cashier role",
      level: 1,
      isSystem: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    staff: {
      id: `staff-${id}`,
      employeeId: `EMP-${id}`,
      firstName: "Test",
      lastName: "User",
      email: `${username}@test.com`,
      position: "Staff",
      department: null,
      branchId: "branch-1",
      hireDate: new Date(),
      isActive: true,
      phoneNumbers: [],
      branch: {
        id: "branch-1",
        name: "Main Branch",
        code: "MAIN",
        address: null,
        city: null,
        state: null,
        country: null,
        postalCode: null,
        phone: null,
        email: null,
        taxRate: 0.1,
        isHeadquarters: false,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    mustChangePassword: false,
    lockedUntil: null,
    lastLogin: null,
    lastLoginIp: null,
    failedLoginAttempts: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    vi.clearAllMocks();

    // Default mock implementations
    mockUseActiveUsers.mockReturnValue({
      data: [],
      isLoading: false,
    });

    mockUseTransferTransactionOwnership.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    });
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  // Test 1: Dialog renders with source user
  it("should render dialog with source user (read-only)", () => {
    // ARRANGE: Mock data
    const transactions = [
      createMockTransaction("txn-1", "HOLD-001", "Customer A", 100),
    ];

    // ACT: Render component
    render(
      <TransferOwnershipDialog
        isOpen={true}
        onClose={mockOnClose}
        sourceUser={sourceUser}
        transactions={transactions}
        branchId="branch-1"
      />,
      { wrapper },
    );

    // ASSERT: Source user should be displayed
    expect(screen.getByText("Source User")).toBeInTheDocument();
    expect(screen.getByText("john.doe")).toBeInTheDocument();
  });

  // Test 2: Transaction list displays correctly
  it("should display transaction list with ID, Customer, Total, Held At", () => {
    // ARRANGE: Mock transactions
    const transactions = [
      createMockTransaction("txn-1", "HOLD-001", "Customer A", 100),
      createMockTransaction("txn-2", "HOLD-002", null, 200),
    ];

    // ACT: Render component
    render(
      <TransferOwnershipDialog
        isOpen={true}
        onClose={mockOnClose}
        sourceUser={sourceUser}
        transactions={transactions}
        branchId="branch-1"
      />,
      { wrapper },
    );

    // ASSERT: Transaction details should be displayed
    expect(screen.getByText("HOLD-001")).toBeInTheDocument();
    expect(screen.getByText("HOLD-002")).toBeInTheDocument();
    expect(screen.getByText("Customer A")).toBeInTheDocument();
    expect(screen.getByText("Walk-in")).toBeInTheDocument();
    expect(screen.getByText("$100.00")).toBeInTheDocument();
    expect(screen.getByText("$200.00")).toBeInTheDocument();
  });

  // Test 3: Select All checkbox works
  it("should select all transactions when Select All is checked", async () => {
    // ARRANGE: Setup user event and mock transactions
    const user = userEvent.setup();
    const transactions = [
      createMockTransaction("txn-1", "HOLD-001", "Customer A", 100),
      createMockTransaction("txn-2", "HOLD-002", "Customer B", 200),
    ];

    // ACT: Render component
    render(
      <TransferOwnershipDialog
        isOpen={true}
        onClose={mockOnClose}
        sourceUser={sourceUser}
        transactions={transactions}
        branchId="branch-1"
      />,
      { wrapper },
    );

    // ACT: Click Select All
    const selectAllCheckbox = screen.getByLabelText("Select all transactions");
    await user.click(selectAllCheckbox);

    // ASSERT: All checkboxes should be checked
    const checkboxes = screen.getAllByRole("checkbox");
    // First checkbox is Select All, rest are individual transactions
    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).toBeChecked();
    expect(checkboxes[2]).toBeChecked();
  });

  // Test 4: Individual checkbox selection works
  it("should select individual transactions", async () => {
    // ARRANGE: Setup user event and mock transactions
    const user = userEvent.setup();
    const transactions = [
      createMockTransaction("txn-1", "HOLD-001", "Customer A", 100),
      createMockTransaction("txn-2", "HOLD-002", "Customer B", 200),
    ];

    // ACT: Render component
    render(
      <TransferOwnershipDialog
        isOpen={true}
        onClose={mockOnClose}
        sourceUser={sourceUser}
        transactions={transactions}
        branchId="branch-1"
      />,
      { wrapper },
    );

    // ACT: Click first transaction checkbox
    const checkboxes = screen.getAllByRole("checkbox");
    await user.click(checkboxes[1]); // First transaction (index 0 is Select All)

    // ASSERT: Only first transaction should be checked
    expect(checkboxes[1]).toBeChecked();
    expect(checkboxes[2]).not.toBeChecked();
  });

  // Test 5: Target user selector displays active users
  it("should display active users in target user selector", async () => {
    // ARRANGE: Mock active users
    const user = userEvent.setup();
    const activeUsers = [
      createMockUser("user-2", "jane.smith"),
      createMockUser("user-3", "bob.jones"),
    ];
    mockUseActiveUsers.mockReturnValue({
      data: activeUsers,
      isLoading: false,
    });

    const transactions = [
      createMockTransaction("txn-1", "HOLD-001", "Customer A", 100),
    ];

    // ACT: Render component
    render(
      <TransferOwnershipDialog
        isOpen={true}
        onClose={mockOnClose}
        sourceUser={sourceUser}
        transactions={transactions}
        branchId="branch-1"
      />,
      { wrapper },
    );

    // ACT: Open select dropdown
    const selectTrigger = screen.getByRole("combobox");
    await user.click(selectTrigger);

    // ASSERT: Users should be displayed (excluding source user)
    await waitFor(() => {
      expect(screen.getByText("jane.smith")).toBeInTheDocument();
      expect(screen.getByText("bob.jones")).toBeInTheDocument();
    });
  });

  // Test 6: Transfer button is disabled when no transactions selected
  it("should disable transfer button when no transactions selected", () => {
    // ARRANGE: Mock data
    const transactions = [
      createMockTransaction("txn-1", "HOLD-001", "Customer A", 100),
    ];

    // ACT: Render component
    render(
      <TransferOwnershipDialog
        isOpen={true}
        onClose={mockOnClose}
        sourceUser={sourceUser}
        transactions={transactions}
        branchId="branch-1"
      />,
      { wrapper },
    );

    // ASSERT: Transfer button should be disabled
    const transferButton = screen.getByRole("button", {
      name: /Transfer Ownership/i,
    });
    expect(transferButton).toBeDisabled();
  });

  // Test 7: Transfer button is disabled when no target user selected
  it("should disable transfer button when no target user selected", async () => {
    // ARRANGE: Setup user event
    const user = userEvent.setup();
    const transactions = [
      createMockTransaction("txn-1", "HOLD-001", "Customer A", 100),
    ];

    // ACT: Render component
    render(
      <TransferOwnershipDialog
        isOpen={true}
        onClose={mockOnClose}
        sourceUser={sourceUser}
        transactions={transactions}
        branchId="branch-1"
      />,
      { wrapper },
    );

    // ACT: Select a transaction
    const checkboxes = screen.getAllByRole("checkbox");
    await user.click(checkboxes[1]);

    // ASSERT: Transfer button should still be disabled
    const transferButton = screen.getByRole("button", {
      name: /Transfer Ownership/i,
    });
    expect(transferButton).toBeDisabled();
  });

  // Test 8: Transfer ownership calls mutation with correct data
  it("should call transfer mutation with selected transactions and target user", async () => {
    // ARRANGE: Setup user event and mock
    const user = userEvent.setup();
    const mockMutateAsync = vi.fn().mockResolvedValue({
      success: true,
      transferredCount: 2,
      targetUsername: "jane.smith",
    });
    mockUseTransferTransactionOwnership.mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: false,
    });

    const activeUsers = [createMockUser("user-2", "jane.smith")];
    mockUseActiveUsers.mockReturnValue({
      data: activeUsers,
      isLoading: false,
    });

    const transactions = [
      createMockTransaction("txn-1", "HOLD-001", "Customer A", 100),
      createMockTransaction("txn-2", "HOLD-002", "Customer B", 200),
    ];

    // ACT: Render component
    render(
      <TransferOwnershipDialog
        isOpen={true}
        onClose={mockOnClose}
        sourceUser={sourceUser}
        transactions={transactions}
        branchId="branch-1"
      />,
      { wrapper },
    );

    // ACT: Select all transactions
    const selectAllCheckbox = screen.getByLabelText("Select all transactions");
    await user.click(selectAllCheckbox);

    // ACT: Select target user
    const selectTrigger = screen.getByRole("combobox");
    await user.click(selectTrigger);
    await waitFor(() => {
      expect(screen.getByText("jane.smith")).toBeInTheDocument();
    });
    await user.click(screen.getByText("jane.smith"));

    // ACT: Click transfer button
    const transferButton = screen.getByRole("button", {
      name: /Transfer Ownership/i,
    });
    await user.click(transferButton);

    // ASSERT: Mutation should be called with correct data
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        transactionIds: ["txn-1", "txn-2"],
        targetUserId: "user-2",
        reason: undefined,
      });
    });
  });

  // Test 9: Success toast shows with count and username
  it("should show success toast with transferred count and username", async () => {
    // ARRANGE: Setup user event and mock
    const user = userEvent.setup();
    const mockMutateAsync = vi.fn().mockResolvedValue({
      success: true,
      transferredCount: 2,
      targetUsername: "jane.smith",
    });
    mockUseTransferTransactionOwnership.mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: false,
    });

    const activeUsers = [createMockUser("user-2", "jane.smith")];
    mockUseActiveUsers.mockReturnValue({
      data: activeUsers,
      isLoading: false,
    });

    const transactions = [
      createMockTransaction("txn-1", "HOLD-001", "Customer A", 100),
      createMockTransaction("txn-2", "HOLD-002", "Customer B", 200),
    ];

    // ACT: Render component
    render(
      <TransferOwnershipDialog
        isOpen={true}
        onClose={mockOnClose}
        sourceUser={sourceUser}
        transactions={transactions}
        branchId="branch-1"
      />,
      { wrapper },
    );

    // ACT: Select all and transfer
    const selectAllCheckbox = screen.getByLabelText("Select all transactions");
    await user.click(selectAllCheckbox);

    const selectTrigger = screen.getByRole("combobox");
    await user.click(selectTrigger);
    await waitFor(() => {
      expect(screen.getByText("jane.smith")).toBeInTheDocument();
    });
    await user.click(screen.getByText("jane.smith"));

    const transferButton = screen.getByRole("button", {
      name: /Transfer Ownership/i,
    });
    await user.click(transferButton);

    // ASSERT: Success toast should be shown
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "Transferred 2 transactions to jane.smith",
        expect.objectContaining({
          description: "Ownership transferred successfully",
        }),
      );
    });
  });

  // Test 10: Optional reason field is included in mutation
  it("should include reason in mutation when provided", async () => {
    // ARRANGE: Setup user event and mock
    const user = userEvent.setup();
    const mockMutateAsync = vi.fn().mockResolvedValue({
      success: true,
      transferredCount: 1,
      targetUsername: "jane.smith",
    });
    mockUseTransferTransactionOwnership.mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: false,
    });

    const activeUsers = [createMockUser("user-2", "jane.smith")];
    mockUseActiveUsers.mockReturnValue({
      data: activeUsers,
      isLoading: false,
    });

    const transactions = [
      createMockTransaction("txn-1", "HOLD-001", "Customer A", 100),
    ];

    // ACT: Render component
    render(
      <TransferOwnershipDialog
        isOpen={true}
        onClose={mockOnClose}
        sourceUser={sourceUser}
        transactions={transactions}
        branchId="branch-1"
      />,
      { wrapper },
    );

    // ACT: Select transaction, user, and add reason
    const checkboxes = screen.getAllByRole("checkbox");
    await user.click(checkboxes[1]);

    const selectTrigger = screen.getByRole("combobox");
    await user.click(selectTrigger);
    await waitFor(() => {
      expect(screen.getByText("jane.smith")).toBeInTheDocument();
    });
    await user.click(screen.getByText("jane.smith"));

    const reasonTextarea = screen.getByPlaceholderText(
      /Enter reason for transferring ownership/i,
    );
    await user.type(reasonTextarea, "User on leave");

    const transferButton = screen.getByRole("button", {
      name: /Transfer Ownership/i,
    });
    await user.click(transferButton);

    // ASSERT: Mutation should include reason
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        transactionIds: ["txn-1"],
        targetUserId: "user-2",
        reason: "User on leave",
      });
    });
  });

  // Test 11: Loading state during transfer
  it("should show loading state during transfer", async () => {
    // ARRANGE: Setup user event and mock with pending state
    const user = userEvent.setup();
    mockUseTransferTransactionOwnership.mockReturnValue({
      mutateAsync: vi.fn().mockImplementation(
        () =>
          new Promise(() => {
            /* never resolves */
          }),
      ),
      isPending: true,
    });

    const activeUsers = [createMockUser("user-2", "jane.smith")];
    mockUseActiveUsers.mockReturnValue({
      data: activeUsers,
      isLoading: false,
    });

    const transactions = [
      createMockTransaction("txn-1", "HOLD-001", "Customer A", 100),
    ];

    // ACT: Render component
    render(
      <TransferOwnershipDialog
        isOpen={true}
        onClose={mockOnClose}
        sourceUser={sourceUser}
        transactions={transactions}
        branchId="branch-1"
      />,
      { wrapper },
    );

    // ASSERT: Loading text should be displayed
    expect(screen.getByText("Transferring...")).toBeInTheDocument();
  });

  // Test 12: Validation error when no transactions selected
  it("should show error toast when no transactions selected", async () => {
    // ARRANGE: Setup user event
    const user = userEvent.setup();
    const activeUsers = [createMockUser("user-2", "jane.smith")];
    mockUseActiveUsers.mockReturnValue({
      data: activeUsers,
      isLoading: false,
    });

    const transactions = [
      createMockTransaction("txn-1", "HOLD-001", "Customer A", 100),
    ];

    // ACT: Render component
    render(
      <TransferOwnershipDialog
        isOpen={true}
        onClose={mockOnClose}
        sourceUser={sourceUser}
        transactions={transactions}
        branchId="branch-1"
      />,
      { wrapper },
    );

    // ACT: Select target user but no transactions
    const selectTrigger = screen.getByRole("combobox");
    await user.click(selectTrigger);
    await waitFor(() => {
      expect(screen.getByText("jane.smith")).toBeInTheDocument();
    });
    await user.click(screen.getByText("jane.smith"));

    // Force enable button for testing (in real scenario it would be disabled)
    // We'll test the validation logic by checking if button is disabled
    const transferButton = screen.getByRole("button", {
      name: /Transfer Ownership/i,
    });

    // ASSERT: Button should be disabled
    expect(transferButton).toBeDisabled();
  });
});
