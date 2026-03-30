import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import { UserList } from "../UserList";
import { toast } from "sonner";
import type { User } from "@meditrack/schema";

// Mock hooks
const mockUseUsers = vi.fn();
const mockUseAuth = vi.fn();
const mockUseArchiveUser = vi.fn();
const mockUseRestoreUser = vi.fn();
const mockUseResetUserPassword = vi.fn();
const mockUseRevokeAllSessions = vi.fn();
const mockUseResetFailedAttempts = vi.fn();

vi.mock("@meditrack/hooks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@meditrack/hooks")>();
  return {
    ...actual,
    useUsers: () => mockUseUsers(),
    useAuth: () => mockUseAuth(),
    useArchiveUser: () => mockUseArchiveUser(),
    useRestoreUser: () => mockUseRestoreUser(),
    useResetUserPassword: () => mockUseResetUserPassword(),
    useRevokeAllSessions: () => mockUseRevokeAllSessions(),
    useResetFailedAttempts: () => mockUseResetFailedAttempts(),
  };
});

// Mock sonner toast
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

// Mock password generator
vi.mock("@/lib/password", () => ({
  generateSecurePassword: () => "TempPass123!",
}));

/**
 * UserList Toggle Feature Tests
 *
 * Tests for the quick enable/disable toggle functionality in the user list.
 * Verifies toggle state, disabled states, confirmation dialogs, and success messages.
 */

describe("UserList - Toggle Feature", () => {
  let queryClient: QueryClient;
  const mockOnEditUser = vi.fn();

  // Helper to create mock users
  const createMockUser = (
    id: string,
    username: string,
    isActive: boolean,
    roleName: string = "User",
  ): User => ({
    id,
    username,
    passwordHash: "hashed",
    pin: null,
    staffId: `staff-${id}`,
    roleId: `role-${roleName.toLowerCase()}`,
    role: "CASHIER",
    isActive,
    userRole: {
      id: `role-${roleName.toLowerCase()}`,
      name: roleName,
      displayName: roleName,
      description: `${roleName} role`,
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
        taxRate: 0,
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
    mockUseUsers.mockReturnValue({
      data: [],
      isLoading: false,
    });

    mockUseAuth.mockReturnValue({
      user: null,
      isAuthenticated: false,
    });

    mockUseArchiveUser.mockReturnValue({
      mutateAsync: vi.fn(),
    });

    mockUseRestoreUser.mockReturnValue({
      mutateAsync: vi.fn(),
    });

    mockUseResetUserPassword.mockReturnValue({
      mutateAsync: vi.fn(),
    });

    mockUseRevokeAllSessions.mockReturnValue({
      mutateAsync: vi.fn(),
    });

    mockUseResetFailedAttempts.mockReturnValue({
      mutateAsync: vi.fn(),
    });
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  // Test 1: Toggle column is rendered after Role column
  it("should render toggle column after Role column", () => {
    // ARRANGE: Mock users data
    const users = [createMockUser("user-1", "testuser", true)];
    mockUseUsers.mockReturnValue({
      data: users,
      isLoading: false,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ASSERT: Active column header should be visible and toggle switch should exist
    const headers = screen.getAllByText(/active/i);
    expect(headers.length).toBeGreaterThan(0);
    expect(screen.getByRole("switch")).toBeInTheDocument();
  });

  // Test 2: Toggle shows ON (checked) when user.isActive === true
  it("should show toggle ON when user is active", () => {
    // ARRANGE: Mock active user
    const users = [createMockUser("user-1", "activeuser", true)];
    mockUseUsers.mockReturnValue({
      data: users,
      isLoading: false,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ASSERT: Switch should be checked
    const toggle = screen.getByRole("switch");
    expect(toggle).toBeChecked();
  });

  // Test 3: Toggle shows OFF (unchecked) when user.isActive === false
  it("should show toggle OFF when user is inactive", () => {
    // ARRANGE: Mock inactive user
    const users = [createMockUser("user-1", "inactiveuser", false)];
    mockUseUsers.mockReturnValue({
      data: users,
      isLoading: false,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ASSERT: Switch should not be checked
    const toggle = screen.getByRole("switch");
    expect(toggle).not.toBeChecked();
  });

  // Test 4: Toggle is disabled for current user
  it("should disable toggle for current user", () => {
    // ARRANGE: Mock current user
    const currentUser = createMockUser("user-1", "currentuser", true);
    mockUseUsers.mockReturnValue({
      data: [currentUser],
      isLoading: false,
    });
    mockUseAuth.mockReturnValue({
      user: currentUser,
      isAuthenticated: true,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ASSERT: Switch should be disabled
    const toggle = screen.getByRole("switch");
    expect(toggle).toBeDisabled();
  });

  // Test 5: Toggle is disabled for last admin user
  it("should disable toggle for last admin user", () => {
    // ARRANGE: Mock single admin user
    const adminUser = createMockUser("user-1", "adminuser", true, "Admin");
    mockUseUsers.mockReturnValue({
      data: [adminUser],
      isLoading: false,
    });
    mockUseAuth.mockReturnValue({
      user: createMockUser("user-2", "otheruser", true),
      isAuthenticated: true,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ASSERT: Switch should be disabled
    const toggle = screen.getByRole("switch");
    expect(toggle).toBeDisabled();
  });

  // Test 6: Toggle is enabled when there are multiple admins
  it("should enable toggle when there are multiple admins", () => {
    // ARRANGE: Mock multiple admin users
    const admin1 = createMockUser("user-1", "admin1", true, "Admin");
    const admin2 = createMockUser("user-2", "admin2", true, "Admin");
    mockUseUsers.mockReturnValue({
      data: [admin1, admin2],
      isLoading: false,
    });
    mockUseAuth.mockReturnValue({
      user: createMockUser("user-3", "otheruser", true),
      isAuthenticated: true,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ASSERT: Both switches should be enabled
    const toggles = screen.getAllByRole("switch");
    expect(toggles[0]).not.toBeDisabled();
    expect(toggles[1]).not.toBeDisabled();
  });

  // Test 7: Clicking toggle opens disable confirmation dialog
  it("should open disable confirmation dialog when clicking active toggle", async () => {
    // ARRANGE: Setup user event and mock active user
    const user = userEvent.setup();
    const activeUser = createMockUser("user-1", "testuser", true);
    mockUseUsers.mockReturnValue({
      data: [activeUser],
      isLoading: false,
    });
    mockUseAuth.mockReturnValue({
      user: createMockUser("user-2", "otheruser", true),
      isAuthenticated: true,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ACT: Click toggle
    const toggle = screen.getByRole("switch");
    await user.click(toggle);

    // ASSERT: Disable dialog should be visible
    await waitFor(() => {
      expect(screen.getByText("Disable User?")).toBeInTheDocument();
      expect(screen.getByText("testuser")).toBeInTheDocument();
    });
  });

  // Test 8: Clicking toggle opens enable confirmation dialog
  it("should open enable confirmation dialog when clicking inactive toggle", async () => {
    // ARRANGE: Setup user event and mock inactive user
    const user = userEvent.setup();
    const inactiveUser = createMockUser("user-1", "testuser", false);
    mockUseUsers.mockReturnValue({
      data: [inactiveUser],
      isLoading: false,
    });
    mockUseAuth.mockReturnValue({
      user: createMockUser("user-2", "otheruser", true),
      isAuthenticated: true,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ACT: Click toggle
    const toggle = screen.getByRole("switch");
    await user.click(toggle);

    // ASSERT: Enable dialog should be visible
    await waitFor(() => {
      expect(screen.getByText("Enable User?")).toBeInTheDocument();
      expect(screen.getByText("testuser")).toBeInTheDocument();
    });
  });

  // Test 9: Disable confirmation calls useArchiveUser
  it("should call useArchiveUser when disable is confirmed", async () => {
    // ARRANGE: Setup user event and mock
    const user = userEvent.setup();
    const activeUser = createMockUser("user-1", "testuser", true);
    const mockMutateAsync = vi.fn().mockResolvedValue(undefined);
    mockUseUsers.mockReturnValue({
      data: [activeUser],
      isLoading: false,
    });
    mockUseAuth.mockReturnValue({
      user: createMockUser("user-2", "otheruser", true),
      isAuthenticated: true,
    });
    mockUseArchiveUser.mockReturnValue({
      mutateAsync: mockMutateAsync,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ACT: Click toggle and confirm
    const toggle = screen.getByRole("switch");
    await user.click(toggle);

    const disableButton = screen.getByRole("button", { name: /Disable/i });
    await user.click(disableButton);

    // ASSERT: useArchiveUser should be called
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        userId: "user-1",
        reason: null,
      });
    });
  });

  // Test 10: Enable confirmation calls useRestoreUser
  it("should call useRestoreUser when enable is confirmed", async () => {
    // ARRANGE: Setup user event and mock
    const user = userEvent.setup();
    const inactiveUser = createMockUser("user-1", "testuser", false);
    const mockMutateAsync = vi.fn().mockResolvedValue(undefined);
    mockUseUsers.mockReturnValue({
      data: [inactiveUser],
      isLoading: false,
    });
    mockUseAuth.mockReturnValue({
      user: createMockUser("user-2", "otheruser", true),
      isAuthenticated: true,
    });
    mockUseRestoreUser.mockReturnValue({
      mutateAsync: mockMutateAsync,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ACT: Click toggle and confirm
    const toggle = screen.getByRole("switch");
    await user.click(toggle);

    const enableButton = screen.getByRole("button", { name: /Enable/i });
    await user.click(enableButton);

    // ASSERT: useRestoreUser should be called
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        userId: "user-1",
        reason: null,
      });
    });
  });

  // Test 11: Success toast shows after disable
  it("should show success toast after disabling user", async () => {
    // ARRANGE: Setup user event and mock
    const user = userEvent.setup();
    const activeUser = createMockUser("user-1", "testuser", true);
    const mockMutateAsync = vi.fn().mockResolvedValue(undefined);
    mockUseUsers.mockReturnValue({
      data: [activeUser],
      isLoading: false,
    });
    mockUseAuth.mockReturnValue({
      user: createMockUser("user-2", "otheruser", true),
      isAuthenticated: true,
    });
    mockUseArchiveUser.mockReturnValue({
      mutateAsync: mockMutateAsync,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ACT: Click toggle and confirm
    const toggle = screen.getByRole("switch");
    await user.click(toggle);

    const disableButton = screen.getByRole("button", { name: /Disable/i });
    await user.click(disableButton);

    // ASSERT: Success toast should be shown
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "testuser has been disabled",
        expect.objectContaining({
          description: "User account deactivated and sessions revoked",
        }),
      );
    });
  });

  // Test 12: Success toast shows after enable
  it("should show success toast after enabling user", async () => {
    // ARRANGE: Setup user event and mock
    const user = userEvent.setup();
    const inactiveUser = createMockUser("user-1", "testuser", false);
    const mockMutateAsync = vi.fn().mockResolvedValue(undefined);
    mockUseUsers.mockReturnValue({
      data: [inactiveUser],
      isLoading: false,
    });
    mockUseAuth.mockReturnValue({
      user: createMockUser("user-2", "otheruser", true),
      isAuthenticated: true,
    });
    mockUseRestoreUser.mockReturnValue({
      mutateAsync: mockMutateAsync,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ACT: Click toggle and confirm
    const toggle = screen.getByRole("switch");
    await user.click(toggle);

    const enableButton = screen.getByRole("button", { name: /Enable/i });
    await user.click(enableButton);

    // ASSERT: Success toast should be shown
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "testuser has been enabled",
        expect.objectContaining({
          description: "User account reactivated successfully",
        }),
      );
    });
  });

  // Test 13: Cancel button closes dialog without action
  it("should close dialog without action when cancel is clicked", async () => {
    // ARRANGE: Setup user event and mock
    const user = userEvent.setup();
    const activeUser = createMockUser("user-1", "testuser", true);
    const mockMutateAsync = vi.fn();
    mockUseUsers.mockReturnValue({
      data: [activeUser],
      isLoading: false,
    });
    mockUseAuth.mockReturnValue({
      user: createMockUser("user-2", "otheruser", true),
      isAuthenticated: true,
    });
    mockUseArchiveUser.mockReturnValue({
      mutateAsync: mockMutateAsync,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ACT: Click toggle and cancel
    const toggle = screen.getByRole("switch");
    await user.click(toggle);

    const cancelButton = screen.getByRole("button", { name: /Cancel/i });
    await user.click(cancelButton);

    // ASSERT: Dialog should close and mutation should not be called
    await waitFor(() => {
      expect(screen.queryByText("Disable User?")).not.toBeInTheDocument();
    });
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });

  // Test 14: Error toast shows on failure
  it("should show error toast on disable failure", async () => {
    // ARRANGE: Setup user event and mock failure
    const user = userEvent.setup();
    const activeUser = createMockUser("user-1", "testuser", true);
    const mockMutateAsync = vi
      .fn()
      .mockRejectedValue(new Error("Network error"));
    mockUseUsers.mockReturnValue({
      data: [activeUser],
      isLoading: false,
    });
    mockUseAuth.mockReturnValue({
      user: createMockUser("user-2", "otheruser", true),
      isAuthenticated: true,
    });
    mockUseArchiveUser.mockReturnValue({
      mutateAsync: mockMutateAsync,
    });

    // ACT: Render component
    render(<UserList searchQuery="" onEditUser={mockOnEditUser} />, {
      wrapper,
    });

    // ACT: Click toggle and confirm
    const toggle = screen.getByRole("switch");
    await user.click(toggle);

    const disableButton = screen.getByRole("button", { name: /Disable/i });
    await user.click(disableButton);

    // ASSERT: Error toast should be shown
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Failed to disable user",
        expect.objectContaining({
          description: "Network error",
        }),
      );
    });
  });
});
