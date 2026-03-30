import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { UserLoginHistoryDrawer } from "../UserLoginHistoryDrawer";
import type { AuditLog } from "@meditrack/schema";

// Mock the useUserLoginHistory hook (system boundary - API calls)
const mockUseUserLoginHistory = vi.fn();

vi.mock("@meditrack/hooks", () => ({
  useUserLoginHistory: () => mockUseUserLoginHistory(),
}));

/**
 * UserLoginHistoryDrawer Component Tests
 *
 * These tests verify the drawer's observable behavior through its public interface.
 * We mock the useUserLoginHistory hook (system boundary) and test how the component
 * responds to different data states.
 *
 * Focus: WHAT the drawer does, not HOW it does it.
 */

describe("UserLoginHistoryDrawer", () => {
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

  // Test 1: Renders with correct header and username
  it("should render with correct header and username", () => {
    // ARRANGE: Mock loading state
    mockUseUserLoginHistory.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    // ACT: Render drawer in open state
    render(
      <UserLoginHistoryDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Header and username should be visible
    expect(screen.getByText(/Login History/i)).toBeInTheDocument();
    expect(screen.getByText("@testuser")).toBeInTheDocument();
  });

  // Test 2: Loading state
  it("should show loading state while fetching data", () => {
    // ARRANGE: Mock loading state
    mockUseUserLoginHistory.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    // ACT: Render drawer in open state
    render(
      <UserLoginHistoryDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Loading spinner should be visible
    const svg = document.querySelector("svg.animate-spin");
    expect(svg).toBeInTheDocument();
  });

  // Test 3: Display login data correctly
  it("should display login data correctly in table", () => {
    // ARRANGE: Mock data with login records
    const mockLogins: AuditLog[] = [
      {
        id: "log-1",
        userId: "user-123",
        username: "testuser",
        branchId: "branch-1",
        action: "LOGIN_SUCCESS",
        resource: "auth",
        resourceId: null,
        success: true,
        timestamp: new Date("2024-03-20T10:00:00Z"),
        ipAddress: "192.168.1.1",
        userAgent: "Mozilla/5.0 Chrome/90.0",
        details: null,
        errorMessage: null,
      },
      {
        id: "log-2",
        userId: "user-123",
        username: "testuser",
        branchId: "branch-1",
        action: "LOGIN_FAILED",
        resource: "auth",
        resourceId: null,
        success: false,
        timestamp: new Date("2024-03-20T09:00:00Z"),
        ipAddress: "192.168.1.2",
        userAgent: "Mozilla/5.0 Firefox/88.0",
        details: "Invalid password",
        errorMessage: "Invalid credentials",
      },
    ];

    mockUseUserLoginHistory.mockReturnValue({
      data: {
        logins: mockLogins,
        total: 2,
        hasMore: false,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserLoginHistoryDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Table should show login data
    expect(screen.getByText("192.168.1.1")).toBeInTheDocument();
    expect(screen.getByText("192.168.1.2")).toBeInTheDocument();
    expect(screen.getByText("Chrome")).toBeInTheDocument();
    expect(screen.getByText("Firefox")).toBeInTheDocument();
    expect(screen.getByText("Success")).toBeInTheDocument();
    expect(screen.getByText("Failed")).toBeInTheDocument();
  });

  // Test 4: Empty state
  it("should show empty state when no logins", () => {
    // ARRANGE: Mock empty data
    mockUseUserLoginHistory.mockReturnValue({
      data: {
        logins: [],
        total: 0,
        hasMore: false,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserLoginHistoryDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Empty state message should be visible
    expect(
      screen.getByText(/No login history found for this user/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Try adjusting your filters/i)).toBeInTheDocument();
  });

  // Test 5: Load More button loads next page
  it("should show Load More button when hasMore is true", () => {
    // ARRANGE: Mock data with hasMore flag
    const mockLogins: AuditLog[] = [
      {
        id: "log-1",
        userId: "user-123",
        username: "testuser",
        branchId: "branch-1",
        action: "LOGIN_SUCCESS",
        resource: "auth",
        resourceId: null,
        success: true,
        timestamp: new Date("2024-03-20T10:00:00Z"),
        ipAddress: "192.168.1.1",
        userAgent: "Mozilla/5.0",
        details: null,
        errorMessage: null,
      },
    ];

    mockUseUserLoginHistory.mockReturnValue({
      data: {
        logins: mockLogins,
        total: 100,
        hasMore: true,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserLoginHistoryDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Load More button should be visible
    expect(screen.getByText("Load More")).toBeInTheDocument();
  });

  // Test 6: Load More button hidden when no more data
  it("should hide Load More button when hasMore is false", () => {
    // ARRANGE: Mock data without more pages
    const mockLogins: AuditLog[] = [
      {
        id: "log-1",
        userId: "user-123",
        username: "testuser",
        branchId: "branch-1",
        action: "LOGIN_SUCCESS",
        resource: "auth",
        resourceId: null,
        success: true,
        timestamp: new Date("2024-03-20T10:00:00Z"),
        ipAddress: "192.168.1.1",
        userAgent: "Mozilla/5.0",
        details: null,
        errorMessage: null,
      },
    ];

    mockUseUserLoginHistory.mockReturnValue({
      data: {
        logins: mockLogins,
        total: 1,
        hasMore: false,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserLoginHistoryDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Load More button should NOT be visible
    expect(screen.queryByText("Load More")).not.toBeInTheDocument();
  });

  // Test 7: Login count badge
  it("should display login count badge in header", () => {
    // ARRANGE: Mock data with total count
    const mockLogins: AuditLog[] = [
      {
        id: "log-1",
        userId: "user-123",
        username: "testuser",
        branchId: "branch-1",
        action: "LOGIN_SUCCESS",
        resource: "auth",
        resourceId: null,
        success: true,
        timestamp: new Date("2024-03-20T10:00:00Z"),
        ipAddress: "192.168.1.1",
        userAgent: "Mozilla/5.0",
        details: null,
        errorMessage: null,
      },
    ];

    mockUseUserLoginHistory.mockReturnValue({
      data: {
        logins: mockLogins,
        total: 42,
        hasMore: false,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserLoginHistoryDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Count badge should show total
    expect(screen.getByText("42")).toBeInTheDocument();
  });
});
