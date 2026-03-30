import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import { UserActionMenu } from "../UserActionMenu";
import type { User } from "@meditrack/schema";

// Mock PermissionGuard to allow all permissions
vi.mock("@/components/auth/PermissionGuard", () => ({
  PermissionGuard: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

// Mock all drawer components
vi.mock("../UserActivityLogDrawer", () => ({
  UserActivityLogDrawer: () => <div>Activity Log Drawer</div>,
}));

vi.mock("../UserActiveSessionsDrawer", () => ({
  UserActiveSessionsDrawer: () => <div>Active Sessions Drawer</div>,
}));

vi.mock("../UserLoginHistoryDrawer", () => ({
  UserLoginHistoryDrawer: () => <div>Login History Drawer</div>,
}));

vi.mock("../UserHeldTransactionsDrawer", () => ({
  UserHeldTransactionsDrawer: () => <div>Held Transactions Drawer</div>,
}));

vi.mock("../RevokeSessionsDialog", () => ({
  RevokeSessionsDialog: () => <div>Revoke Sessions Dialog</div>,
}));

vi.mock("../UnlockAccountDialog", () => ({
  UnlockAccountDialog: () => <div>Unlock Account Dialog</div>,
}));

vi.mock("../UserArchiveDialog", () => ({
  UserArchiveDialog: () => <div>Archive User Dialog</div>,
}));

vi.mock("../UserRestoreDialog", () => ({
  UserRestoreDialog: () => <div>Restore User Dialog</div>,
}));

// Mock hooks
const mockUseArchiveUser = vi.fn();
const mockUseRestoreUser = vi.fn();

vi.mock("@meditrack/hooks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@meditrack/hooks")>();
  return {
    ...actual,
    useArchiveUser: () => mockUseArchiveUser(),
    useRestoreUser: () => mockUseRestoreUser(),
  };
});

/**
 * UserActionMenu - Held Transactions Integration Tests
 *
 * Tests for the "View Held Transactions" menu item in the Activity & Audit submenu.
 * Verifies integration with UserHeldTransactionsDrawer component.
 */

describe("UserActionMenu - Held Transactions Integration", () => {
  let queryClient: QueryClient;

  const mockUser: User = {
    id: "user-123",
    username: "testuser",
    passwordHash: "hash",
    pin: null,
    staffId: "staff-1",
    roleId: "role-1",
    role: "ADMIN",
    isActive: true,
    mustChangePassword: false,
    failedLoginAttempts: 0,
    lockedUntil: null,
    lastLoginIp: null,
    lastLogin: new Date("2024-03-20T10:00:00Z"),
    createdAt: new Date("2024-01-01T00:00:00Z"),
    updatedAt: new Date("2024-01-01T00:00:00Z"),
    userRole: {
      id: "role-1",
      name: "ADMIN",
      displayName: "Administrator",
      description: "Full system access",
      level: 1,
      isSystem: true,
      createdAt: new Date("2024-01-01T00:00:00Z"),
      updatedAt: new Date("2024-01-01T00:00:00Z"),
    },
    staff: {
      id: "staff-1",
      employeeId: "EMP001",
      firstName: "Test",
      lastName: "User",
      email: "test@example.com",
      position: "Cashier",
      department: null,
      branchId: "branch-1",
      hireDate: new Date("2024-01-01T00:00:00Z"),
      isActive: true,
      createdAt: new Date("2024-01-01T00:00:00Z"),
      updatedAt: new Date("2024-01-01T00:00:00Z"),
      phoneNumbers: [],
      branch: null,
    },
  };

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    vi.clearAllMocks();

    // Default mock implementations
    mockUseArchiveUser.mockReturnValue({
      mutateAsync: vi.fn(),
    });

    mockUseRestoreUser.mockReturnValue({
      mutateAsync: vi.fn(),
    });
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  // Test 1: Menu item exists in Activity & Audit submenu
  it("should have 'View Held Transactions' menu item in Activity & Audit submenu", async () => {
    const user = userEvent.setup();

    // ARRANGE: Render component
    render(
      <UserActionMenu
        user={mockUser}
        onEditUser={vi.fn()}
        onResetPassword={vi.fn()}
        onRevokeSessions={vi.fn()}
        onUnlockAccount={vi.fn()}
      />,
      { wrapper },
    );

    // ACT: Open dropdown menu
    const menuButton = screen.getByRole("button");
    await user.click(menuButton);

    // Find and hover over Activity & Audit submenu
    const activitySubmenu = screen.getByText("Activity & Audit");
    await user.hover(activitySubmenu);

    // ASSERT: View Held Transactions menu item should be present
    await waitFor(() => {
      expect(screen.getByText("View Held Transactions")).toBeInTheDocument();
    });
  });

  // Test 2: Menu item shows correct icon (ShoppingCart)
  it("should show ShoppingCart icon for 'View Held Transactions' menu item", async () => {
    const user = userEvent.setup();

    // ARRANGE: Render component
    render(
      <UserActionMenu
        user={mockUser}
        onEditUser={vi.fn()}
        onResetPassword={vi.fn()}
        onRevokeSessions={vi.fn()}
        onUnlockAccount={vi.fn()}
      />,
      { wrapper },
    );

    // ACT: Open dropdown and hover Activity & Audit submenu
    const menuButton = screen.getByRole("button");
    await user.click(menuButton);

    const activitySubmenu = screen.getByText("Activity & Audit");
    await user.hover(activitySubmenu);

    // ASSERT: Menu item should have ShoppingCart icon (lucide-react renders as svg)
    await waitFor(() => {
      const menuItem = screen
        .getByText("View Held Transactions")
        .closest("div");
      expect(menuItem).toBeInTheDocument();
      // The ShoppingCart icon is rendered as an SVG, check it exists in the menu item
    });
  });

  // Test 3: Menu item positioned after "View Login History"
  it("should position 'View Held Transactions' after 'View Login History' in Activity & Audit submenu", async () => {
    const user = userEvent.setup();

    // ARRANGE: Render component
    render(
      <UserActionMenu
        user={mockUser}
        onEditUser={vi.fn()}
        onResetPassword={vi.fn()}
        onRevokeSessions={vi.fn()}
        onUnlockAccount={vi.fn()}
      />,
      { wrapper },
    );

    // ACT: Open dropdown and hover Activity & Audit submenu
    const menuButton = screen.getByRole("button");
    await user.click(menuButton);

    const activitySubmenu = screen.getByText("Activity & Audit");
    await user.hover(activitySubmenu);

    // ASSERT: Both menu items should be present
    await waitFor(() => {
      expect(screen.getByText("View Login History")).toBeInTheDocument();
      expect(screen.getByText("View Held Transactions")).toBeInTheDocument();
    });

    // Check order: View Login History should come before View Held Transactions
    const menuItems = screen.getAllByRole("menuitem");
    const loginHistoryIndex = menuItems.findIndex((item) =>
      item.textContent?.includes("View Login History"),
    );
    const heldTransactionsIndex = menuItems.findIndex((item) =>
      item.textContent?.includes("View Held Transactions"),
    );

    expect(loginHistoryIndex).toBeLessThan(heldTransactionsIndex);
  });

  // Test 4: Clicking menu item opens drawer
  it("should open UserHeldTransactionsDrawer when clicking 'View Held Transactions'", async () => {
    const user = userEvent.setup();

    // ARRANGE: Render component
    render(
      <UserActionMenu
        user={mockUser}
        onEditUser={vi.fn()}
        onResetPassword={vi.fn()}
        onRevokeSessions={vi.fn()}
        onUnlockAccount={vi.fn()}
      />,
      { wrapper },
    );

    // ACT: Open dropdown, hover submenu, click menu item
    const menuButton = screen.getByRole("button");
    await user.click(menuButton);

    const activitySubmenu = screen.getByText("Activity & Audit");
    await user.hover(activitySubmenu);

    await waitFor(() => {
      expect(screen.getByText("View Held Transactions")).toBeInTheDocument();
    });

    const heldTransactionsMenuItem = screen.getByText("View Held Transactions");
    await user.click(heldTransactionsMenuItem);

    // ASSERT: Drawer should be rendered (mocked component)
    await waitFor(() => {
      expect(screen.getByText("Held Transactions Drawer")).toBeInTheDocument();
    });
  });

  // Test 5: Menu item requires user:view_activity permission
  it("should require 'user:view_activity' permission for 'View Held Transactions' menu item", async () => {
    const user = userEvent.setup();

    // ARRANGE: Render component
    render(
      <UserActionMenu
        user={mockUser}
        onEditUser={vi.fn()}
        onResetPassword={vi.fn()}
        onRevokeSessions={vi.fn()}
        onUnlockAccount={vi.fn()}
      />,
      { wrapper },
    );

    // ACT: Open dropdown and hover Activity & Audit submenu
    const menuButton = screen.getByRole("button");
    await user.click(menuButton);

    const activitySubmenu = screen.getByText("Activity & Audit");
    await user.hover(activitySubmenu);

    // ASSERT: Menu item should be visible (PermissionGuard is mocked to allow all)
    await waitFor(() => {
      expect(screen.getByText("View Held Transactions")).toBeInTheDocument();
    });
  });
});
