import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { RevokeSessionsDialog } from "../RevokeSessionsDialog";
import { toast } from "sonner";

// Mock sonner toast at system boundary
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

/**
 * RevokeSessionsDialog Component Tests
 *
 * These tests verify the dialog's observable behavior through its public interface.
 * We mock the toast notifications (system boundary) and test how the component
 * responds to user interactions and API responses.
 *
 * Focus: WHAT the dialog does, not HOW it does it.
 */

describe("RevokeSessionsDialog", () => {
  let queryClient: QueryClient;
  const mockOnRevoke = vi.fn();
  const mockOnClose = vi.fn();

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

  // Test 1: Dialog renders when open with username
  it("should render dialog with username when open", () => {
    // ARRANGE & ACT: Render dialog in open state
    render(
      <RevokeSessionsDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRevoke={mockOnRevoke}
      />,
      { wrapper },
    );

    // ASSERT: Dialog should show title and username in description
    expect(screen.getByText("Revoke All Sessions?")).toBeInTheDocument();
    expect(
      screen.getByText(
        /This will immediately log out testuser from all devices/i,
      ),
    ).toBeInTheDocument();
  });

  // Test 2: Dialog shows warning message
  it("should display warning message about logging out user", () => {
    // ARRANGE & ACT: Render dialog
    render(
      <RevokeSessionsDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="johndoe"
        onRevoke={mockOnRevoke}
      />,
      { wrapper },
    );

    // ASSERT: Warning message should contain username
    expect(
      screen.getByText(
        /This will immediately log out johndoe from all devices/i,
      ),
    ).toBeInTheDocument();
  });

  // Test 3: Reason textarea is optional and editable
  it("should allow entering optional reason text", async () => {
    // ARRANGE: Setup user event
    const user = userEvent.setup();

    // ACT: Render dialog and type in textarea
    render(
      <RevokeSessionsDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRevoke={mockOnRevoke}
      />,
      { wrapper },
    );

    const textarea = screen.getByPlaceholderText(
      /Enter reason for revoking sessions/i,
    );
    await user.type(textarea, "Security breach detected");

    // ASSERT: Textarea should contain typed text
    expect(textarea).toHaveValue("Security breach detected");
  });

  // Test 4: Cancel button closes dialog without calling onRevoke
  it("should close dialog without revoking when cancel is clicked", async () => {
    // ARRANGE: Setup user event
    const user = userEvent.setup();

    // ACT: Render dialog and click cancel
    render(
      <RevokeSessionsDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRevoke={mockOnRevoke}
      />,
      { wrapper },
    );

    const cancelButton = screen.getByRole("button", { name: /cancel/i });
    await user.click(cancelButton);

    // ASSERT: onClose should be called, onRevoke should NOT be called
    expect(mockOnClose).toHaveBeenCalledTimes(1);
    expect(mockOnRevoke).not.toHaveBeenCalled();
  });

  // Test 5: Revoke button calls onRevoke with userId and reason
  it("should call onRevoke with userId and reason when revoke is clicked", async () => {
    // ARRANGE: Setup user event and mock successful revoke
    const user = userEvent.setup();
    mockOnRevoke.mockResolvedValue({ count: 3 });

    // ACT: Render dialog, enter reason, and click revoke
    render(
      <RevokeSessionsDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRevoke={mockOnRevoke}
      />,
      { wrapper },
    );

    const textarea = screen.getByPlaceholderText(
      /Enter reason for revoking sessions/i,
    );
    await user.type(textarea, "Suspicious activity");

    const revokeButton = screen.getByRole("button", {
      name: /revoke all sessions/i,
    });
    await user.click(revokeButton);

    // ASSERT: onRevoke should be called with correct parameters
    await waitFor(() => {
      expect(mockOnRevoke).toHaveBeenCalledWith(
        "user-123",
        "Suspicious activity",
      );
    });
  });

  // Test 6: Success toast shows with session count after revoke
  it("should show success toast with session count after successful revoke", async () => {
    // ARRANGE: Setup user event and mock successful revoke
    const user = userEvent.setup();
    mockOnRevoke.mockResolvedValue({ count: 3 });

    // ACT: Render dialog and click revoke
    render(
      <RevokeSessionsDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRevoke={mockOnRevoke}
      />,
      { wrapper },
    );

    const revokeButton = screen.getByRole("button", {
      name: /revoke all sessions/i,
    });
    await user.click(revokeButton);

    // ASSERT: Success toast should show with username and count
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "All sessions revoked for testuser",
        expect.objectContaining({
          description: "3 sessions revoked",
        }),
      );
    });
  });

  // Test 7: Error toast shows on failure
  it("should show error toast when revoke fails", async () => {
    // ARRANGE: Setup user event and mock failed revoke
    const user = userEvent.setup();
    const error = new Error("Network error");
    mockOnRevoke.mockRejectedValue(error);

    // ACT: Render dialog and click revoke
    render(
      <RevokeSessionsDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRevoke={mockOnRevoke}
      />,
      { wrapper },
    );

    const revokeButton = screen.getByRole("button", {
      name: /revoke all sessions/i,
    });
    await user.click(revokeButton);

    // ASSERT: Error toast should show with error message
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Failed to revoke sessions",
        expect.objectContaining({
          description: "Network error",
        }),
      );
    });
  });

  // Test 8: Loading state disables buttons and shows spinner
  it("should disable buttons and show spinner during loading", async () => {
    // ARRANGE: Setup user event and mock slow revoke
    const user = userEvent.setup();
    mockOnRevoke.mockImplementation(
      () =>
        new Promise((resolve) => setTimeout(() => resolve({ count: 2 }), 100)),
    );

    // ACT: Render dialog and click revoke
    render(
      <RevokeSessionsDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRevoke={mockOnRevoke}
      />,
      { wrapper },
    );

    const revokeButton = screen.getByRole("button", {
      name: /revoke all sessions/i,
    });
    await user.click(revokeButton);

    // ASSERT: Buttons should be disabled and spinner should be visible
    expect(revokeButton).toBeDisabled();
    expect(screen.getByRole("button", { name: /cancel/i })).toBeDisabled();

    // The Loader2 component renders as an svg with animate-spin class
    const spinner = document.querySelector("svg.animate-spin");
    expect(spinner).toBeInTheDocument();
  });

  // Test 9: Dialog closes after successful revoke
  it("should close dialog after successful revoke", async () => {
    // ARRANGE: Setup user event and mock successful revoke
    const user = userEvent.setup();
    mockOnRevoke.mockResolvedValue({ count: 1 });

    // ACT: Render dialog and click revoke
    render(
      <RevokeSessionsDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRevoke={mockOnRevoke}
      />,
      { wrapper },
    );

    const revokeButton = screen.getByRole("button", {
      name: /revoke all sessions/i,
    });
    await user.click(revokeButton);

    // ASSERT: onClose should be called after successful revoke
    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  // Test 10: Revoke without reason (optional field)
  it("should call onRevoke with undefined reason when textarea is empty", async () => {
    // ARRANGE: Setup user event and mock successful revoke
    const user = userEvent.setup();
    mockOnRevoke.mockResolvedValue({ count: 2 });

    // ACT: Render dialog and click revoke without entering reason
    render(
      <RevokeSessionsDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRevoke={mockOnRevoke}
      />,
      { wrapper },
    );

    const revokeButton = screen.getByRole("button", {
      name: /revoke all sessions/i,
    });
    await user.click(revokeButton);

    // ASSERT: onRevoke should be called with undefined reason
    await waitFor(() => {
      expect(mockOnRevoke).toHaveBeenCalledWith("user-123", undefined);
    });
  });

  // Test 11: Success toast handles singular session count
  it("should show correct grammar for single session", async () => {
    // ARRANGE: Setup user event and mock successful revoke with 1 session
    const user = userEvent.setup();
    mockOnRevoke.mockResolvedValue({ count: 1 });

    // ACT: Render dialog and click revoke
    render(
      <RevokeSessionsDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRevoke={mockOnRevoke}
      />,
      { wrapper },
    );

    const revokeButton = screen.getByRole("button", {
      name: /revoke all sessions/i,
    });
    await user.click(revokeButton);

    // ASSERT: Success toast should show "1 session" (singular)
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "All sessions revoked for testuser",
        expect.objectContaining({
          description: "1 session revoked",
        }),
      );
    });
  });
});
