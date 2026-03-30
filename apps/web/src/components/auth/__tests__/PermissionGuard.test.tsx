import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { PermissionGuard } from "../PermissionGuard";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

// Mock the hooks
const mockUseAuthToken = vi.fn();
const mockUsePermissions = vi.fn();

vi.mock("@/hooks/useAuthToken", () => ({
  useAuthToken: () => mockUseAuthToken(),
}));

vi.mock("@meditrack/hooks", async () => {
  const actual = await vi.importActual("@meditrack/hooks");
  return {
    ...actual,
    usePermissions: () => mockUsePermissions(),
  };
});

describe("PermissionGuard", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    vi.clearAllMocks();

    // Default mock: user has token
    mockUseAuthToken.mockReturnValue({
      token: "mock-token",
      setToken: vi.fn(),
      removeToken: vi.fn(),
    });
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it("should render children when user has permission", () => {
    mockUsePermissions.mockReturnValue({
      permissions: ["user:create"],
      hasPermission: (perm: string) => perm === "user:create",
      hasAnyPermission: vi.fn(),
      hasAllPermissions: vi.fn(),
      isAdmin: false,
    });

    render(
      <PermissionGuard permission="user:create">
        <button>Create User</button>
      </PermissionGuard>,
      { wrapper },
    );

    expect(screen.getByText("Create User")).toBeInTheDocument();
  });

  it("should hide children when user lacks permission", () => {
    mockUsePermissions.mockReturnValue({
      permissions: ["user:read"],
      hasPermission: (perm: string) => perm === "user:read",
      hasAnyPermission: vi.fn(),
      hasAllPermissions: vi.fn(),
      isAdmin: false,
    });

    render(
      <PermissionGuard permission="user:create">
        <button>Create User</button>
      </PermissionGuard>,
      { wrapper },
    );

    expect(screen.queryByText("Create User")).not.toBeInTheDocument();
  });

  it("should render fallback when user lacks permission and fallback provided", () => {
    mockUsePermissions.mockReturnValue({
      permissions: ["user:read"],
      hasPermission: (perm: string) => perm === "user:read",
      hasAnyPermission: vi.fn(),
      hasAllPermissions: vi.fn(),
      isAdmin: false,
    });

    render(
      <PermissionGuard
        permission="user:create"
        fallback={<button disabled>Create User (No Permission)</button>}
      >
        <button>Create User</button>
      </PermissionGuard>,
      { wrapper },
    );

    expect(screen.queryByText("Create User")).not.toBeInTheDocument();
    expect(screen.getByText("Create User (No Permission)")).toBeInTheDocument();
  });

  it("should show children when user has wildcard permission", () => {
    mockUsePermissions.mockReturnValue({
      permissions: ["*"],
      hasPermission: () => true, // Wildcard grants all permissions
      hasAnyPermission: vi.fn(),
      hasAllPermissions: vi.fn(),
      isAdmin: true,
    });

    render(
      <PermissionGuard permission="user:create">
        <button>Create User</button>
      </PermissionGuard>,
      { wrapper },
    );

    expect(screen.getByText("Create User")).toBeInTheDocument();
  });

  it("should hide children when no token present", () => {
    mockUseAuthToken.mockReturnValue({
      token: null,
      setToken: vi.fn(),
      removeToken: vi.fn(),
    });

    mockUsePermissions.mockReturnValue({
      permissions: [],
      hasPermission: () => false,
      hasAnyPermission: vi.fn(),
      hasAllPermissions: vi.fn(),
      isAdmin: false,
    });

    render(
      <PermissionGuard permission="user:create">
        <button>Create User</button>
      </PermissionGuard>,
      { wrapper },
    );

    expect(screen.queryByText("Create User")).not.toBeInTheDocument();
  });

  it("should work with new user management permissions", () => {
    mockUsePermissions.mockReturnValue({
      permissions: [
        "user:view_activity",
        "user:lock",
        "user:archive",
        "user:change_role",
      ],
      hasPermission: (perm: string) =>
        [
          "user:view_activity",
          "user:lock",
          "user:archive",
          "user:change_role",
        ].includes(perm),
      hasAnyPermission: vi.fn(),
      hasAllPermissions: vi.fn(),
      isAdmin: false,
    });

    const { rerender } = render(
      <PermissionGuard permission="user:view_activity">
        <button>View Activity</button>
      </PermissionGuard>,
      { wrapper },
    );
    expect(screen.getByText("View Activity")).toBeInTheDocument();

    rerender(
      <PermissionGuard permission="user:lock">
        <button>Lock Account</button>
      </PermissionGuard>,
    );
    expect(screen.getByText("Lock Account")).toBeInTheDocument();

    rerender(
      <PermissionGuard permission="user:unlock">
        <button>Unlock Account</button>
      </PermissionGuard>,
    );
    expect(screen.queryByText("Unlock Account")).not.toBeInTheDocument();
  });
});
