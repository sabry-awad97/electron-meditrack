import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { UserActionMenu } from "../UserActionMenu";
import type { User } from "@meditrack/schema";

// Mock the orpc client to avoid window errors
vi.mock("@meditrack/api/client", () => ({
  createElectronClient: () => ({}),
}));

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
 * UserActionMenu Restore Integration Tests
 *
 * E2E tests for restore user integration with UserActionMenu.
 * Tests the complete flow from menu visibility to restore dialog.
 *
 * Acceptance Criteria:
 * - "Restore User" menu item replaces "Archive User" when user.isActive === false
 * - Menu item only visible for archived users
 * - Dialog state managed in UserActionMenu
 * - Restore flow works end-to-end
 */

describe("UserActionMenu - Restore User Integration", () => {
  let queryClient: QueryClient;

  const createMockUser = (isActive: boolean): User => ({
    id: "user-123",
    username: "testuser",
    passwordHash: "hash",
    pin: null,
    staffId: "staff-1",
    roleId: "role-1",
    role: "ADMIN",
    isActive,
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
  });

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

  // Test 1: Archive User shown for active users
  it("should show 'Archive User' menu item for active users", async () => {
    const user = userEvent.setup();
    const activeUser = createMockUser(true);

    // ACT: Render menu with active user
    render(
      <UserActionMenu
        user={activeUser}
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

    // ASSERT: Archive User should be visible
    await waitFor(() => {
      expect(screen.getByText("Archive User")).toBeInTheDocument();
    });

    // ASSERT: Restore User should NOT be visible
    expect(screen.queryByText("Restore User")).not.toBeInTheDocument();
  });

  // Test 2: Restore User shown for archived users
  it("should show 'Restore User' menu item for archived users (isActive === false)", async () => {
    const user = userEvent.setup();
    const archivedUser = createMockUser(false);

    // ACT: Render menu with archived user
    render(
      <UserActionMenu
        user={archivedUser}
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

    // ASSERT: Restore User should be visible
    await waitFor(() => {
      expect(screen.getByText("Restore User")).toBeInTheDocument();
    });

    // ASSERT: Archive User should NOT be visible
    expect(screen.queryByText("Archive User")).not.toBeInTheDocument();
  });

  // Test 3: Restore User menu item has correct icon
  it("should show ArchiveRestore icon for 'Restore User' menu item", async () => {
    const user = userEvent.setup();
    const archivedUser = createMockUser(false);

    // ACT: Render menu with archived user
    render(
      <UserActionMenu
        user={archivedUser}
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

    // ASSERT: Menu item should have ArchiveRestore icon (lucide-react renders as svg)
    await waitFor(() => {
      const menuItem = screen.getByText("Restore User").closest("div");
      expect(menuItem).toBeInTheDocument();
      // The ArchiveRestore icon is rendered as an SVG
      const svg = menuItem?.querySelector("svg");
      expect(svg).toBeInTheDocument();
    });
  });

  // Test 4: Clicking Restore User opens dialog
  it("should open UserRestoreDialog when 'Restore User' is clicked", async () => {
    const user = userEvent.setup();
    const archivedUser = createMockUser(false);

    // ACT: Render menu with archived user
    render(
      <UserActionMenu
        user={archivedUser}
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

    // Click Restore User
    await waitFor(() => {
      expect(screen.getByText("Restore User")).toBeInTheDocument();
    });

    const restoreMenuItem = screen.getByText("Restore User");
    await user.click(restoreMenuItem);

    // ASSERT: Dialog should open with correct title
    await waitFor(() => {
      expect(screen.getByText("Restore User?")).toBeInTheDocument();
    });
  });

  // Test 5: UserRestoreDialog receives correct props
  it("should pass correct props to UserRestoreDialog", async () => {
    const user = userEvent.setup();
    const archivedUser = createMockUser(false);

    // ACT: Render menu with archived user
    render(
      <UserActionMenu
        user={archivedUser}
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

    // Click Restore User
    await waitFor(() => {
      expect(screen.getByText("Restore User")).toBeInTheDocument();
    });

    const restoreMenuItem = screen.getByText("Restore User");
    await user.click(restoreMenuItem);

    // ASSERT: Dialog should show username
    await waitFor(() => {
      expect(screen.getByText(/testuser/)).toBeInTheDocument();
    });
  });

  // Test 6: Restore flow calls useRestoreUser mutation
  it("should call useRestoreUser mutation when restore is confirmed", async () => {
    const user = userEvent.setup();
    const archivedUser = createMockUser(false);
    const mockMutateAsync = vi.fn().mockResolvedValue(undefined);

    mockUseRestoreUser.mockReturnValue({
      mutateAsync: mockMutateAsync,
    });

    // ACT: Render menu with archived user
    render(
      <UserActionMenu
        user={archivedUser}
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

    // Click Restore User
    await waitFor(() => {
      expect(screen.getByText("Restore User")).toBeInTheDocument();
    });

    const restoreMenuItem = screen.getByText("Restore User");
    await user.click(restoreMenuItem);

    // Wait for dialog to open and click confirm
    await waitFor(() => {
      expect(screen.getByText("Restore User?")).toBeInTheDocument();
    });

    // Find and click the Restore User button in the dialog
    const confirmButtons = screen.getAllByText("Restore User");
    const confirmButton = confirmButtons.find(
      (btn) => btn.closest("button") !== null,
    );

    if (confirmButton) {
      await user.click(confirmButton);
    }

    // ASSERT: Mutation should be called with correct parameters
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        userId: "user-123",
        reason: null,
      });
    });
  });

  // Test 7: Menu visibility is conditional based on isActive
  it("should conditionally render menu items based on user.isActive", async () => {
    const user = userEvent.setup();

    // Test with active user
    const activeUser = createMockUser(true);
    const { rerender } = render(
      <UserActionMenu
        user={activeUser}
        onEditUser={vi.fn()}
        onResetPassword={vi.fn()}
        onRevokeSessions={vi.fn()}
        onUnlockAccount={vi.fn()}
      />,
      { wrapper },
    );

    let menuButton = screen.getByRole("button");
    await user.click(menuButton);

    await waitFor(() => {
      expect(screen.getByText("Archive User")).toBeInTheDocument();
    });

    // Close menu
    await user.keyboard("{Escape}");

    // Test with archived user
    const archivedUser = createMockUser(false);
    rerender(
      <QueryClientProvider client={queryClient}>
        <UserActionMenu
          user={archivedUser}
          onEditUser={vi.fn()}
          onResetPassword={vi.fn()}
          onRevokeSessions={vi.fn()}
          onUnlockAccount={vi.fn()}
        />
      </QueryClientProvider>,
    );

    menuButton = screen.getByRole("button");
    await user.click(menuButton);

    await waitFor(() => {
      expect(screen.getByText("Restore User")).toBeInTheDocument();
    });
  });
});
