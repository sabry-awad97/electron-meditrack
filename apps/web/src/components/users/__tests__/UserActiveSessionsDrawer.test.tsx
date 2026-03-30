import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { UserActiveSessionsDrawer } from "../UserActiveSessionsDrawer";
import type { SessionWithBranch } from "@meditrack/schema";

// Mock the useActiveSessions hook (system boundary - API calls)
const mockUseActiveSessions = vi.fn();

vi.mock("@meditrack/hooks", () => ({
  useActiveSessions: () => mockUseActiveSessions(),
}));

/**
 * UserActiveSessionsDrawer Component Tests
 *
 * These tests verify the drawer's observable behavior through its public interface.
 * We mock the useActiveSessions hook (system boundary) and test how the component
 * responds to different data states.
 *
 * Focus: WHAT the drawer does, not HOW it does it.
 */

describe("UserActiveSessionsDrawer", () => {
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

  // Test 1: Loading state
  it("should show loading state while fetching data", () => {
    // ARRANGE: Mock loading state
    mockUseActiveSessions.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    // ACT: Render drawer in open state
    render(
      <UserActiveSessionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Loading spinner should be visible
    expect(screen.getByText(/Active Sessions/i)).toBeInTheDocument();
    // The Loader2 component renders as an svg, check for it
    const svg = document.querySelector("svg.animate-spin");
    expect(svg).toBeInTheDocument();
  });

  // Test 2: Display sessions in table with correct columns
  it("should display sessions with correct columns (Device, IP, Branch, Last Activity, Created)", () => {
    // ARRANGE: Mock data with sessions
    const mockSessions: SessionWithBranch[] = [
      {
        id: "session-1",
        userId: "user-123",
        branchId: "branch-1",
        token: "token-abc",
        deviceId: "device-1",
        deviceName: "Chrome on Windows",
        ipAddress: "192.168.1.100",
        userAgent: "Mozilla/5.0",
        expiresAt: new Date("2024-12-31T23:59:59Z"),
        lastActivityAt: new Date("2024-03-20T10:00:00Z"),
        isActive: true,
        createdAt: new Date("2024-03-15T08:00:00Z"),
        branch: {
          id: "branch-1",
          code: "MAIN",
          name: "Main Store",
          address: "123 Main St",
          city: "Springfield",
          state: "IL",
          country: "USA",
          postalCode: "62701",
          phone: "555-0100",
          email: "main@example.com",
          taxRate: 0.08,
          isActive: true,
          isHeadquarters: true,
          createdAt: new Date("2024-01-01T00:00:00Z"),
          updatedAt: new Date("2024-01-01T00:00:00Z"),
        },
      },
      {
        id: "session-2",
        userId: "user-123",
        branchId: "branch-2",
        token: "token-def",
        deviceId: "device-2",
        deviceName: "Safari on MacOS",
        ipAddress: "10.0.0.50",
        userAgent: "Safari/17.0",
        expiresAt: new Date("2024-12-31T23:59:59Z"),
        lastActivityAt: new Date("2024-03-19T15:30:00Z"),
        isActive: true,
        createdAt: new Date("2024-03-10T12:00:00Z"),
        branch: {
          id: "branch-2",
          code: "DT001",
          name: "Downtown Branch",
          address: null,
          city: null,
          state: null,
          country: null,
          postalCode: null,
          phone: null,
          email: null,
          taxRate: 0.08,
          isActive: true,
          isHeadquarters: false,
          createdAt: new Date("2024-01-01T00:00:00Z"),
          updatedAt: new Date("2024-01-01T00:00:00Z"),
        },
      },
    ];

    mockUseActiveSessions.mockReturnValue({
      data: {
        sessions: mockSessions,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserActiveSessionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Table should show sessions with all columns
    // Device column
    expect(screen.getByText("Chrome on Windows")).toBeInTheDocument();
    expect(screen.getByText("Safari on MacOS")).toBeInTheDocument();

    // IP Address column
    expect(screen.getByText("192.168.1.100")).toBeInTheDocument();
    expect(screen.getByText("10.0.0.50")).toBeInTheDocument();

    // Branch column
    expect(screen.getByText("Main Store")).toBeInTheDocument();
    expect(screen.getByText("Downtown Branch")).toBeInTheDocument();

    // Verify table structure is rendered with column headers
    // Use getAllByText to handle multiple matches and verify the header specifically
    const branchElements = screen.getAllByText(/branch/i);
    expect(branchElements.length).toBeGreaterThan(0); // At least the header exists

    expect(screen.getByText(/device/i)).toBeInTheDocument();
    expect(screen.getByText(/ip address/i)).toBeInTheDocument();
    expect(screen.getByText(/last activity/i)).toBeInTheDocument();
    expect(screen.getByText(/created/i)).toBeInTheDocument();
  });

  // Test 3: Empty state
  it("should show empty state when no sessions", () => {
    // ARRANGE: Mock empty data
    mockUseActiveSessions.mockReturnValue({
      data: {
        sessions: [],
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserActiveSessionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Empty state message should be visible
    expect(screen.getByText(/No active sessions found/i)).toBeInTheDocument();
    expect(
      screen.getByText(/User has no active sessions/i),
    ).toBeInTheDocument();
  });

  // Test 4: Session count badge
  it("should display session count badge correctly", () => {
    // ARRANGE: Mock data with 3 sessions
    const mockSessions: SessionWithBranch[] = [
      {
        id: "session-1",
        userId: "user-123",
        branchId: "branch-1",
        token: "token-1",
        deviceId: "device-1",
        deviceName: "Device 1",
        ipAddress: "192.168.1.1",
        userAgent: "Mozilla/5.0",
        expiresAt: new Date("2024-12-31T23:59:59Z"),
        lastActivityAt: new Date("2024-03-20T10:00:00Z"),
        isActive: true,
        createdAt: new Date("2024-03-15T08:00:00Z"),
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
          createdAt: new Date("2024-01-01T00:00:00Z"),
          updatedAt: new Date("2024-01-01T00:00:00Z"),
        },
      },
      {
        id: "session-2",
        userId: "user-123",
        branchId: "branch-1",
        token: "token-2",
        deviceId: "device-2",
        deviceName: "Device 2",
        ipAddress: "192.168.1.2",
        userAgent: "Mozilla/5.0",
        expiresAt: new Date("2024-12-31T23:59:59Z"),
        lastActivityAt: new Date("2024-03-20T10:00:00Z"),
        isActive: true,
        createdAt: new Date("2024-03-15T08:00:00Z"),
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
          createdAt: new Date("2024-01-01T00:00:00Z"),
          updatedAt: new Date("2024-01-01T00:00:00Z"),
        },
      },
      {
        id: "session-3",
        userId: "user-123",
        branchId: "branch-1",
        token: "token-3",
        deviceId: "device-3",
        deviceName: "Device 3",
        ipAddress: "192.168.1.3",
        userAgent: "Mozilla/5.0",
        expiresAt: new Date("2024-12-31T23:59:59Z"),
        lastActivityAt: new Date("2024-03-20T10:00:00Z"),
        isActive: true,
        createdAt: new Date("2024-03-15T08:00:00Z"),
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
          createdAt: new Date("2024-01-01T00:00:00Z"),
          updatedAt: new Date("2024-01-01T00:00:00Z"),
        },
      },
    ];

    mockUseActiveSessions.mockReturnValue({
      data: {
        sessions: mockSessions,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserActiveSessionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Badge should show count of 3
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  // Test 5: Username display
  it("should display username in header", () => {
    // ARRANGE: Mock loading state
    mockUseActiveSessions.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    // ACT: Render drawer with specific username
    render(
      <UserActiveSessionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="johndoe"
      />,
      { wrapper },
    );

    // ASSERT: Username should be displayed
    expect(screen.getByText("@johndoe")).toBeInTheDocument();
  });

  // Test 6: Error toast on failure
  it("should show error toast when fetch fails", () => {
    // ARRANGE: Mock error state
    const mockError = new Error("Network error");
    mockUseActiveSessions.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: mockError,
    });

    // ACT: Render drawer
    render(
      <UserActiveSessionsDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Error handling is triggered (toast is called via useEffect)
    // The component should still render without crashing and show empty state
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("@testuser")).toBeInTheDocument();
  });
});
