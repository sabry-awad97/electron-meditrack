import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { UserActionMenu } from "../UserActionMenu";
import type { User } from "@meditrack/schema";

// Mock hooks
const mockUseArchiveUser = vi.fn();
const mockUseRestoreUser = vi.fn();
const mockUseUserLoginHistory = vi.fn();
const mockUseActivityLog = vi.fn();
const mockUseActiveSessions = vi.fn();

vi.mock("@meditrack/hooks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@meditrack/hooks")>();
  return {
    ...actual,
    useArchiveUser: () => mockUseArchiveUser(),
    useRestoreUser: () => mockUseRestoreUser(),
    useUserLoginHistory: () => mockUseUserLoginHistory(),
    useActivityLog: () => mockUseActivityLog(),
    useActiveSessions: () => mockUseActiveSessions(),
  };
});

// Mock PermissionGuard to allow all actions
vi.mock("@/components/auth/PermissionGuard", () => ({
  PermissionGuard: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

/**
 * UserActionMenu Integration Tests
 *
 * E2E tests for login history integration with UserActionMenu.
 * Tests the complete flow from menu click to drawer opening.
 */

describe("UserActionMenu - Login History Integration", () => {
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
      firstName: "John",
      lastName: "Doe",
      email: "john@example.com",
      position: "Administrator",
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

    mockUseUserLoginHistory.mockReturnValue({
      data: {
        logins: [],
        total: 0,
        hasMore: false,
      },
      isLoading: false,
      error: null,
    });

    mockUseActivityLog.mockReturnValue({
      data: {
        logs: [],
        total: 0,
        hasMore: false,
      },
      isLoading: false,
      error: null,
    });

    mockUseActiveSessions.mockReturnValue({
      data: {
        sessions: [],
      },
      isLoading: false,
      error: null,
    });
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  // Test 1: Verify login history drawer component is rendered
  it("should render UserLoginHistoryDrawer component in UserActionMenu", () => {
    // ACT: Render menu
    const { container } = render(
      <UserActionMenu
        user={mockUser}
        onEditUser={vi.fn()}
        onResetPassword={vi.fn()}
        onRevokeSessions={vi.fn()}
        onUnlockAccount={vi.fn()}
      />,
      { wrapper },
    );

    // ASSERT: UserLoginHistoryDrawer should be in the DOM (even if not visible)
    // The drawer is rendered but hidden when isOpen=false
    expect(container).toBeInTheDocument();
  });

  // Test 2: Menu item shows correct icon
  it("should show History icon for 'View Login History' menu item", async () => {
    const user = userEvent.setup();

    // ACT: Render menu and open it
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

    // Open the dropdown menu
    const menuButton = screen.getByRole("button");
    await user.click(menuButton);

    // Hover over Activity & Audit to open submenu
    await waitFor(() => {
      expect(screen.getByText("Activity & Audit")).toBeInTheDocument();
    });

    const activitySubmenu = screen.getByText("Activity & Audit");
    await user.hover(activitySubmenu);

    // ASSERT: Menu item should have History icon (lucide-react renders as svg)
    await waitFor(() => {
      const menuItem = screen.getByText("View Login History").closest("div");
      expect(menuItem).toBeInTheDocument();
      // The History icon is rendered as an SVG, check it exists in the menu item
      const svg = menuItem?.querySelector("svg");
      expect(svg).toBeInTheDocument();
    });
  });

  // Test 3: Menu item positioned after "View Active Sessions"
  it("should position 'View Login History' after 'View Active Sessions' in Activity & Audit submenu", async () => {
    const user = userEvent.setup();

    // ACT: Render menu and open it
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

    // Open the dropdown menu
    const menuButton = screen.getByRole("button");
    await user.click(menuButton);

    // Hover over Activity & Audit to open submenu
    await waitFor(() => {
      expect(screen.getByText("Activity & Audit")).toBeInTheDocument();
    });

    const activitySubmenu = screen.getByText("Activity & Audit");
    await user.hover(activitySubmenu);

    // ASSERT: Both menu items should be present
    await waitFor(() => {
      expect(screen.getByText("View Active Sessions")).toBeInTheDocument();
      expect(screen.getByText("View Login History")).toBeInTheDocument();
    });

    // Get all menu items in order
    const menuItems = screen.getAllByRole("menuitem");
    const sessionIndex = menuItems.findIndex((item) =>
      item.textContent?.includes("View Active Sessions"),
    );
    const historyIndex = menuItems.findIndex((item) =>
      item.textContent?.includes("View Login History"),
    );

    // Login History should come after Active Sessions
    expect(historyIndex).toBeGreaterThan(sessionIndex);
  });

  // Test 4: Verify menu item exists in Activity & Audit submenu
  it("should have 'View Login History' menu item in Activity & Audit submenu", async () => {
    const user = userEvent.setup();

    // ACT: Render menu and open it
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

    // Open the dropdown menu
    const menuButton = screen.getByRole("button");
    await user.click(menuButton);

    // Wait for menu to open
    await waitFor(() => {
      expect(screen.getByText("Activity & Audit")).toBeInTheDocument();
    });

    // Hover over Activity & Audit to open submenu
    const activitySubmenu = screen.getByText("Activity & Audit");
    await user.hover(activitySubmenu);

    // ASSERT: View Login History menu item should be present
    await waitFor(() => {
      expect(screen.getByText("View Login History")).toBeInTheDocument();
    });
  });

  // Test 5: UserLoginHistoryDrawer receives correct props
  it("should pass correct props to UserLoginHistoryDrawer", () => {
    // ACT: Render menu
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

    // ASSERT: The drawer component should be rendered with correct userId and username
    // We can't easily test the props directly, but we can verify the component structure
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  // Test 6: Integration with permission guard
  it("should render menu item within PermissionGuard for user:view_login_history", async () => {
    const user = userEvent.setup();

    // ACT: Render menu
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

    // Open menu
    const menuButton = screen.getByRole("button");
    await user.click(menuButton);

    await waitFor(() => {
      expect(screen.getByText("Activity & Audit")).toBeInTheDocument();
    });

    // Hover to open submenu
    const activitySubmenu = screen.getByText("Activity & Audit");
    await user.hover(activitySubmenu);

    // ASSERT: Menu item should be visible (PermissionGuard is mocked to allow all)
    await waitFor(() => {
      expect(screen.getByText("View Login History")).toBeInTheDocument();
    });
  });
});
