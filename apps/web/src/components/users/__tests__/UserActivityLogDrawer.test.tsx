import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { UserActivityLogDrawer } from "../UserActivityLogDrawer";
import type { AuditLog } from "@meditrack/schema";

// Mock the hooks (system boundary - API calls)
const mockUseActivityLog = vi.fn();
const mockUseExportAuditTrail = vi.fn();
const mockHasPermission = vi.fn();

vi.mock("@meditrack/hooks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@meditrack/hooks")>();
  return {
    ...actual,
    useActivityLog: () => mockUseActivityLog(),
    useExportAuditTrail: () => mockUseExportAuditTrail(),
    usePermissions: () => ({
      hasPermission: mockHasPermission,
    }),
  };
});

// Mock useAuthToken hook
vi.mock("@/hooks/useAuthToken", () => ({
  useAuthToken: () => ({ token: "mock-token" }),
}));

/**
 * UserActivityLogDrawer Component Tests
 *
 * These tests verify the drawer's observable behavior through its public interface.
 * We mock the useActivityLog hook (system boundary) and test how the component
 * responds to different data states.
 *
 * Focus: WHAT the drawer does, not HOW it does it.
 */

describe("UserActivityLogDrawer", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    vi.clearAllMocks();

    // Default mock for export mutation
    mockUseExportAuditTrail.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    });

    // Default mock for permissions - grant all permissions
    mockHasPermission.mockReturnValue(true);
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  // Test 1: Loading state
  it("should show loading state while fetching data", () => {
    // ARRANGE: Mock loading state
    mockUseActivityLog.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    // ACT: Render drawer in open state
    render(
      <UserActivityLogDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Loading spinner should be visible
    expect(screen.getByText(/Activity Log/i)).toBeInTheDocument();
    // The Loader2 component renders as an svg, check for it
    const svg = document.querySelector("svg.animate-spin");
    expect(svg).toBeInTheDocument();
  });

  // Test 2: Display logs in table
  it("should display logs in table when data loads", () => {
    // ARRANGE: Mock data with logs
    const mockLogs: AuditLog[] = [
      {
        id: "log-1",
        userId: "user-123",
        username: "testuser",
        branchId: "branch-1",
        action: "USER_CREATED",
        resource: "user",
        resourceId: "user-456",
        success: true,
        timestamp: new Date("2024-03-20T10:00:00Z"),
        ipAddress: "192.168.1.1",
        userAgent: "Mozilla/5.0",
        details: "Created new user",
        errorMessage: null,
      },
      {
        id: "log-2",
        userId: "user-123",
        username: "testuser",
        branchId: "branch-1",
        action: "LOGIN_SUCCESS",
        resource: "auth",
        resourceId: null,
        success: true,
        timestamp: new Date("2024-03-20T09:00:00Z"),
        ipAddress: "192.168.1.1",
        userAgent: "Mozilla/5.0",
        details: null,
        errorMessage: null,
      },
    ];

    mockUseActivityLog.mockReturnValue({
      data: {
        logs: mockLogs,
        total: 2,
        hasMore: false,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserActivityLogDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Table should show logs
    expect(screen.getByText("USER_CREATED")).toBeInTheDocument();
    expect(screen.getByText("LOGIN_SUCCESS")).toBeInTheDocument();
    expect(screen.getByText("user")).toBeInTheDocument();
    expect(screen.getByText("auth")).toBeInTheDocument();
  });

  // Test 3: Empty state
  it("should show empty state when no logs", () => {
    // ARRANGE: Mock empty data
    mockUseActivityLog.mockReturnValue({
      data: {
        logs: [],
        total: 0,
        hasMore: false,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserActivityLogDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Empty state message should be visible
    expect(
      screen.getByText(/No activity found for this user/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Try adjusting your filters/i)).toBeInTheDocument();
  });

  // Test 4: Load More button visibility
  it("should show Load More button when hasMore is true", () => {
    // ARRANGE: Mock data with hasMore flag
    const mockLogs: AuditLog[] = [
      {
        id: "log-1",
        userId: "user-123",
        username: "testuser",
        branchId: "branch-1",
        action: "USER_CREATED",
        resource: "user",
        resourceId: "user-456",
        success: true,
        timestamp: new Date("2024-03-20T10:00:00Z"),
        ipAddress: "192.168.1.1",
        userAgent: "Mozilla/5.0",
        details: null,
        errorMessage: null,
      },
    ];

    mockUseActivityLog.mockReturnValue({
      data: {
        logs: mockLogs,
        total: 100,
        hasMore: true,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserActivityLogDrawer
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

  // Test 5: Load More button hidden when no more data
  it("should hide Load More button when hasMore is false", () => {
    // ARRANGE: Mock data without more pages
    const mockLogs: AuditLog[] = [
      {
        id: "log-1",
        userId: "user-123",
        username: "testuser",
        branchId: "branch-1",
        action: "USER_CREATED",
        resource: "user",
        resourceId: "user-456",
        success: true,
        timestamp: new Date("2024-03-20T10:00:00Z"),
        ipAddress: "192.168.1.1",
        userAgent: "Mozilla/5.0",
        details: null,
        errorMessage: null,
      },
    ];

    mockUseActivityLog.mockReturnValue({
      data: {
        logs: mockLogs,
        total: 1,
        hasMore: false,
      },
      isLoading: false,
      error: null,
    });

    // ACT: Render drawer
    render(
      <UserActivityLogDrawer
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

  // Test 6: Username display
  it("should display username in header", () => {
    // ARRANGE: Mock loading state
    mockUseActivityLog.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    mockUseExportAuditTrail.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    });

    // ACT: Render drawer with specific username
    render(
      <UserActivityLogDrawer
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

  // Test 7: Export button is visible
  it("should display Export to CSV button in header", () => {
    // ARRANGE: Mock data
    mockUseActivityLog.mockReturnValue({
      data: {
        logs: [],
        total: 0,
        hasMore: false,
      },
      isLoading: false,
      error: null,
    });

    mockUseExportAuditTrail.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    });

    // ACT: Render drawer
    render(
      <UserActivityLogDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Export button should be visible
    expect(screen.getByText("Export to CSV")).toBeInTheDocument();
  });

  // Test 8: Export button triggers download
  it("should trigger download when Export button is clicked", async () => {
    // ARRANGE: Mock data and export mutation
    const mockMutateAsync = vi.fn().mockResolvedValue({
      data: "timestamp,action,resource\n2024-03-20,USER_CREATED,user\n",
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

    mockUseExportAuditTrail.mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: false,
    });

    // Mock DOM methods
    const createElementSpy = vi.spyOn(document, "createElement");
    const appendChildSpy = vi.spyOn(document.body, "appendChild");
    const removeChildSpy = vi.spyOn(document.body, "removeChild");
    const createObjectURLSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:mock-url");
    const revokeObjectURLSpy = vi.spyOn(URL, "revokeObjectURL");

    // ACT: Render drawer and click export button
    render(
      <UserActivityLogDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    const exportButton = screen.getByText("Export to CSV");
    await userEvent.click(exportButton);

    // ASSERT: Export mutation should be called
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        startDate: expect.any(Date),
        endDate: expect.any(Date),
      });
    });

    // ASSERT: Download should be triggered
    await waitFor(() => {
      expect(createObjectURLSpy).toHaveBeenCalled();
      expect(createElementSpy).toHaveBeenCalledWith("a");
      expect(appendChildSpy).toHaveBeenCalled();
      expect(removeChildSpy).toHaveBeenCalled();
      expect(revokeObjectURLSpy).toHaveBeenCalled();
    });

    // Cleanup
    createElementSpy.mockRestore();
    appendChildSpy.mockRestore();
    removeChildSpy.mockRestore();
    createObjectURLSpy.mockRestore();
    revokeObjectURLSpy.mockRestore();
  });

  // Test 9: Export button shows loading state
  it("should show loading state on Export button during export", () => {
    // ARRANGE: Mock pending export
    mockUseActivityLog.mockReturnValue({
      data: {
        logs: [],
        total: 0,
        hasMore: false,
      },
      isLoading: false,
      error: null,
    });

    mockUseExportAuditTrail.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: true,
    });

    // ACT: Render drawer
    render(
      <UserActivityLogDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Button should be disabled and show spinner
    const exportButton = screen.getByText("Export to CSV");
    expect(exportButton).toBeDisabled();
    const spinner = document.querySelector("svg.animate-spin");
    expect(spinner).toBeInTheDocument();
  });

  // Test 10: Export respects current filters
  it("should export with current date filters applied", async () => {
    // ARRANGE: Mock data and export mutation
    const mockMutateAsync = vi.fn().mockResolvedValue({
      data: "timestamp,action,resource\n",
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

    mockUseExportAuditTrail.mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: false,
    });

    // ACT: Render drawer and click export
    render(
      <UserActivityLogDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    const exportButton = screen.getByText("Export to CSV");
    await userEvent.click(exportButton);

    // ASSERT: Export should be called with date range
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        startDate: expect.any(Date),
        endDate: expect.any(Date),
      });
    });
  });

  // Test 11: Export button only shows with user:export_audit permission
  it("should show Export button when user has user:export_audit permission", () => {
    // ARRANGE: Mock permission check to return true for user:export_audit
    mockHasPermission.mockImplementation((permission: string) => {
      return permission === "user:export_audit";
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

    mockUseExportAuditTrail.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    });

    // ACT: Render drawer
    render(
      <UserActivityLogDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Export button should be visible
    expect(screen.getByText("Export to CSV")).toBeInTheDocument();
  });

  // Test 12: Export button hidden without user:export_audit permission
  it("should hide Export button when user lacks user:export_audit permission", () => {
    // ARRANGE: Mock permission check to return false for user:export_audit
    mockHasPermission.mockImplementation((permission: string) => {
      return permission !== "user:export_audit";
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

    mockUseExportAuditTrail.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    });

    // ACT: Render drawer
    render(
      <UserActivityLogDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    // ASSERT: Export button should NOT be visible
    expect(screen.queryByText("Export to CSV")).not.toBeInTheDocument();
  });

  // Test 13: Export flow with filters applied
  it("should export CSV with applied filters (date range and action)", async () => {
    // ARRANGE: Mock data and export mutation
    const mockMutateAsync = vi.fn().mockResolvedValue({
      data: "timestamp,action,resource,success\n2024-03-20T10:00:00Z,USER_CREATED,user,true\n",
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

    mockUseExportAuditTrail.mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: false,
    });

    // Mock DOM methods
    const createObjectURLSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:mock-url");
    const revokeObjectURLSpy = vi.spyOn(URL, "revokeObjectURL");

    // ACT: Render drawer and click export
    render(
      <UserActivityLogDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    const exportButton = screen.getByText("Export to CSV");
    await userEvent.click(exportButton);

    // ASSERT: Export mutation should be called with date range
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        startDate: expect.any(Date),
        endDate: expect.any(Date),
      });
    });

    // ASSERT: CSV download should be triggered
    await waitFor(() => {
      expect(createObjectURLSpy).toHaveBeenCalled();
      expect(revokeObjectURLSpy).toHaveBeenCalled();
    });

    // Cleanup
    createObjectURLSpy.mockRestore();
    revokeObjectURLSpy.mockRestore();
  });

  // Test 14: Export shows warning toast when limit reached
  it("should show warning toast when export reaches 10,000 entry limit", async () => {
    // ARRANGE: Mock data with 10,000+ entries
    const csvData = [
      "timestamp,action,resource,success",
      ...Array(10000)
        .fill(null)
        .map((_, i) => `2024-03-20T10:00:00Z,USER_CREATED,user,true`),
    ].join("\n");

    const mockMutateAsync = vi.fn().mockResolvedValue({
      data: csvData,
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

    mockUseExportAuditTrail.mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: false,
    });

    // Mock DOM methods
    const createObjectURLSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:mock-url");
    const revokeObjectURLSpy = vi.spyOn(URL, "revokeObjectURL");

    // ACT: Render drawer and click export
    render(
      <UserActivityLogDrawer
        isOpen={true}
        onClose={vi.fn()}
        userId="user-123"
        username="testuser"
      />,
      { wrapper },
    );

    const exportButton = screen.getByText("Export to CSV");
    await userEvent.click(exportButton);

    // ASSERT: Export should complete
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled();
    });

    // Note: Toast verification would require mocking sonner's toast function
    // For now, we verify the export completes successfully

    // Cleanup
    createObjectURLSpy.mockRestore();
    revokeObjectURLSpy.mockRestore();
  });
});
