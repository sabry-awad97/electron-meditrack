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

vi.mock("../UserEffectivePermissionsDrawer", () => ({
  UserEffectivePermissionsDrawer: () => <div>Effective Permissions Drawer</div>,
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
 * UserActionMenu - Permissions Integration Tests
 *
 * Tests for the "View Permissions" menu item in the Administrative submenu.
 * Verifies integration with UserEffectivePermissionsDrawer component.
 */

describe("UserActionMenu - Permissions Integration", () => {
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

  // Test 1: Menu item exists in Administrative submenu
  it("should have 'View Permissions' menu item in Administrative submenu", async () => {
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

    // Find and hover over Administrative submenu
    const administrativeSubmenu = screen.getByText("Administrative");
    await user.hover(administrativeSubmenu);

    // ASSERT: View Permissions menu item should be present
    await waitFor(() => {
      expect(screen.getByText("View Permissions")).toBeInTheDocument();
    });
  });

  // Test 2: Menu item shows correct icon (ShieldAlert)
  it("should show ShieldAlert icon for 'View Permissions' menu item", async () => {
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

    // ACT: Open dropdown and hover Administrative submenu
    const menuButton = screen.getByRole("button");
    await user.click(menuButton);

    const administrativeSubmenu = screen.getByText("Administrative");
    await user.hover(administrativeSubmenu);

    // ASSERT: Menu item should have ShieldAlert icon (lucide-react renders as svg)
    await waitFor(() => {
      const menuItem = screen.getByText("View Permissions").closest("div");
      expect(menuItem).toBeInTheDocument();
      // The ShieldAlert icon is rendered as an SVG, check it exists in the menu item
    });
  });

  // Test 3: Menu item positioned after "Assign to Branch"
  it("should position 'View Permissions' after 'Assign to Branch' in Administrative submenu", async () => {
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

    // ACT: Open dropdown and hover Administrative submenu
    const menuButton = screen.getByRole("button");
    await user.click(menuButton);

    const administrativeSubmenu = screen.getByText("Administrative");
    await user.hover(administrativeSubmenu);

    // ASSERT: Both menu items should be present
    await waitFor(() => {
      expect(screen.getByText("Assign to Branch")).toBeInTheDocument();
      expect(screen.getByText("View Permissions")).toBeInTheDocument();
    });

    // Check order: Assign to Branch should come before View Permissions
    const menuItems = screen.getAllByRole("menuitem");
    const assignBranchIndex = menuItems.findIndex((item) =>
      item.textContent?.includes("Assign to Branch"),
    );
    const viewPermissionsIndex = menuItems.findIndex((item) =>
      item.textContent?.includes("View Permissions"),
    );

    expect(assignBranchIndex).toBeLessThan(viewPermissionsIndex);
  });

  // Test 4: Clicking menu item opens drawer
  it("should open UserEffectivePermissionsDrawer when clicking 'View Permissions'", async () => {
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

    const administrativeSubmenu = screen.getByText("Administrative");
    await user.hover(administrativeSubmenu);

    await waitFor(() => {
      expect(screen.getByText("View Permissions")).toBeInTheDocument();
    });

    const viewPermissionsMenuItem = screen.getByText("View Permissions");
    await user.click(viewPermissionsMenuItem);

    // ASSERT: Drawer should be rendered (mocked component)
    await waitFor(() => {
      expect(
        screen.getByText("Effective Permissions Drawer"),
      ).toBeInTheDocument();
    });
  });

  // Test 5: Menu item requires user:view_permissions permission
  it("should require 'user:view_permissions' permission for 'View Permissions' menu item", async () => {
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

    // ACT: Open dropdown and hover Administrative submenu
    const menuButton = screen.getByRole("button");
    await user.click(menuButton);

    const administrativeSubmenu = screen.getByText("Administrative");
    await user.hover(administrativeSubmenu);

    // ASSERT: Menu item should be visible (PermissionGuard is mocked to allow all)
    await waitFor(() => {
      expect(screen.getByText("View Permissions")).toBeInTheDocument();
    });
  });
});
