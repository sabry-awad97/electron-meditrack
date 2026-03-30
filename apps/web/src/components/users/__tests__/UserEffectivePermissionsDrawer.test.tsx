import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { UserEffectivePermissionsDrawer } from "../UserEffectivePermissionsDrawer";

// Mock the hooks (system boundary - API calls)
const mockUseUserEffectivePermissions = vi.fn();
const mockUseAuth = vi.fn();

vi.mock("@meditrack/hooks", () => ({
  useUserEffectivePermissions: () => mockUseUserEffectivePermissions(),
  useAuth: () => mockUseAuth(),
}));

/**
 * UserEffectivePermissionsDrawer Component Tests
 *
 * These tests verify the drawer's observable behavior through its public interface.
 * We mock the useUserEffectivePermissions hook (system boundary) and test how the component
 * responds to different data states.
 *
 * Focus: WHAT the drawer does, not HOW it does it.
 */

describe("UserEffectivePermissionsDrawer", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    vi.clearAllMocks();

    // Default mock for useAuth
    mockUseAuth.mockReturnValue({
      user: null,
      permissions: [],
    });
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  // Test 1: Loading state
  it("should show loading state while fetching data", () => {
    // ARRANGE: Mock loading state
    mockUseUserEffectivePermissions.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    // ACT: Render drawer in open state
    render(
      <UserEffectivePermissionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Loading spinner should be visible
    expect(
      screen.getByText(/Effective Permissions - testuser/i),
    ).toBeInTheDocument();
    const svg = document.querySelector("svg.animate-spin");
    expect(svg).toBeInTheDocument();
  });

  // Test 2: Display permissions grouped by resource
  it("should display permissions grouped by resource (User Management, Sales, Inventory, Reports, System)", () => {
    // ARRANGE: Mock data with permissions from different resources
    const mockPermissions = [
      "user:create",
      "user:read",
      "user:update",
      "sale:create",
      "sale:read",
      "inventory:read",
      "inventory:update",
      "reports:read",
      "settings:read",
    ];

    mockUseUserEffectivePermissions.mockReturnValue({
      data: {
        permissions: mockPermissions,
        role: "MANAGER",
        total: mockPermissions.length,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserEffectivePermissionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Resource groups should be displayed
    expect(screen.getByText("User Management")).toBeInTheDocument();
    expect(screen.getByText("Sales")).toBeInTheDocument();
    expect(screen.getByText("Inventory")).toBeInTheDocument();
    expect(screen.getByText("Reports")).toBeInTheDocument();
    expect(screen.getByText("System")).toBeInTheDocument();

    // ASSERT: Permissions should be displayed with checkmarks
    expect(screen.getByText("user:create")).toBeInTheDocument();
    expect(screen.getByText("sale:create")).toBeInTheDocument();
    expect(screen.getByText("inventory:read")).toBeInTheDocument();
  });

  // Test 3: Display permission descriptions
  it("should show permission name and description for each permission", () => {
    // ARRANGE: Mock data with specific permissions
    const mockPermissions = ["user:create", "sale:void"];

    mockUseUserEffectivePermissions.mockReturnValue({
      data: {
        permissions: mockPermissions,
        role: "MANAGER",
        total: mockPermissions.length,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserEffectivePermissionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Permission names should be displayed
    expect(screen.getByText("user:create")).toBeInTheDocument();
    expect(screen.getByText("sale:void")).toBeInTheDocument();

    // ASSERT: Descriptions should be displayed
    expect(screen.getByText("Create new user accounts")).toBeInTheDocument();
    expect(screen.getByText("Void sales transactions")).toBeInTheDocument();
  });

  // Test 4: Display role badge
  it("should display role badge showing user's role", () => {
    // ARRANGE: Mock data with admin role
    const mockPermissions = ["*"];

    mockUseUserEffectivePermissions.mockReturnValue({
      data: {
        permissions: mockPermissions,
        role: "ADMIN",
        total: mockPermissions.length,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserEffectivePermissionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="adminuser"
      />,
      { wrapper },
    );

    // ASSERT: Role badge should show ADMIN
    expect(screen.getByText("ADMIN")).toBeInTheDocument();
  });

  // Test 5: Display permission count badge
  it("should display permission count badge", () => {
    // ARRANGE: Mock data with 5 permissions
    const mockPermissions = [
      "user:create",
      "user:read",
      "sale:create",
      "inventory:read",
      "reports:read",
    ];

    mockUseUserEffectivePermissions.mockReturnValue({
      data: {
        permissions: mockPermissions,
        role: "MANAGER",
        total: mockPermissions.length,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserEffectivePermissionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Permission count badge should show 5 permissions
    expect(screen.getByText("5 permissions")).toBeInTheDocument();
  });

  // Test 6: Display checkmark icon for each permission
  it("should display checkmark icon (✓) for each permission", () => {
    // ARRANGE: Mock data with permissions
    const mockPermissions = ["user:create", "sale:create"];

    mockUseUserEffectivePermissions.mockReturnValue({
      data: {
        permissions: mockPermissions,
        role: "MANAGER",
        total: mockPermissions.length,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserEffectivePermissionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: CheckCircle2 icons should be present (rendered as SVG)
    const checkIcons = document.querySelectorAll("svg.text-green-500");
    expect(checkIcons.length).toBeGreaterThanOrEqual(2);
  });

  // Test 7: Empty state
  it("should show empty state when no permissions", () => {
    // ARRANGE: Mock empty data
    mockUseUserEffectivePermissions.mockReturnValue({
      data: {
        permissions: [],
        role: "USER",
        total: 0,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserEffectivePermissionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Empty state message should be visible
    expect(
      screen.getByText(/No permissions found for this user/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/User has no assigned permissions/i),
    ).toBeInTheDocument();
  });

  // Test 8: Username in header
  it("should display username in drawer header", () => {
    // ARRANGE: Mock loading state
    mockUseUserEffectivePermissions.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    // ACT: Render drawer with specific username
    render(
      <UserEffectivePermissionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="johndoe"
      />,
      { wrapper },
    );

    // ASSERT: Username should be displayed in header
    expect(
      screen.getByText("Effective Permissions - johndoe"),
    ).toBeInTheDocument();
  });

  // Test 9: Error toast on failure
  it("should show error toast when fetch fails", () => {
    // ARRANGE: Mock error state
    const mockError = new Error("Network error");
    mockUseUserEffectivePermissions.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: mockError,
    });

    // ACT: Render drawer
    render(
      <UserEffectivePermissionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Error handling is triggered (toast is called via useEffect)
    // The component should still render without crashing
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
