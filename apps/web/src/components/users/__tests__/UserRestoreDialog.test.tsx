import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import { UserRestoreDialog } from "../UserRestoreDialog";
import { toast } from "sonner";

// Mock sonner toast (system boundary - notifications)
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

/**
 * UserRestoreDialog Component Tests
 *
 * These tests verify the dialog's observable behavior through its public interface.
 * We mock the toast notifications (system boundary) and test how the component
 * responds to different user interactions and API states.
 *
 * Focus: WHAT the dialog does, not HOW it does it.
 */

describe("UserRestoreDialog", () => {
  let queryClient: QueryClient;
  const mockOnRestore = vi.fn();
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
  it("should render dialog when open with username", () => {
    // ARRANGE & ACT: Render dialog in open state
    render(
      <UserRestoreDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="johndoe"
        onRestore={mockOnRestore}
      />,
      { wrapper },
    );

    // ASSERT: Dialog should be visible with username
    expect(screen.getByText("Restore User?")).toBeInTheDocument();
    expect(screen.getByText(/johndoe/)).toBeInTheDocument();
  });

  // Test 2: Dialog shows confirmation message about reactivation
  it("should show confirmation message about reactivation", () => {
    // ARRANGE & ACT: Render dialog
    render(
      <UserRestoreDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRestore={mockOnRestore}
      />,
      { wrapper },
    );

    // ASSERT: Confirmation message should be visible
    expect(screen.getByText(/This will reactivate/i)).toBeInTheDocument();
    expect(
      screen.getByText(/They will be able to log in again/i),
    ).toBeInTheDocument();
  });

  // Test 3: Reason textarea is optional and editable
  it("should allow editing optional reason textarea", async () => {
    // ARRANGE: Setup user event
    const user = userEvent.setup();

    // ACT: Render dialog
    render(
      <UserRestoreDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRestore={mockOnRestore}
      />,
      { wrapper },
    );

    // ASSERT: Textarea should be present and editable
    const textarea = screen.getByPlaceholderText(
      /Enter reason for restoring this user/i,
    );
    expect(textarea).toBeInTheDocument();

    // ACT: Type in textarea
    await user.type(textarea, "Employee returned");

    // ASSERT: Text should be updated
    expect(textarea).toHaveValue("Employee returned");
  });

  // Test 4: Cancel button closes dialog without calling onRestore
  it("should close dialog without restoring when cancel is clicked", async () => {
    // ARRANGE: Setup user event
    const user = userEvent.setup();

    // ACT: Render dialog
    render(
      <UserRestoreDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRestore={mockOnRestore}
      />,
      { wrapper },
    );

    // ACT: Click cancel button
    const cancelButton = screen.getByText("Cancel");
    await user.click(cancelButton);

    // ASSERT: onClose should be called, onRestore should not
    expect(mockOnClose).toHaveBeenCalledTimes(1);
    expect(mockOnRestore).not.toHaveBeenCalled();
  });

  // Test 5: Restore button calls onRestore with userId and reason
  it("should call onRestore with userId and reason when restore is clicked", async () => {
    // ARRANGE: Setup user event and mock successful restore
    const user = userEvent.setup();
    mockOnRestore.mockResolvedValue(undefined);

    // ACT: Render dialog
    render(
      <UserRestoreDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRestore={mockOnRestore}
      />,
      { wrapper },
    );

    // ACT: Type reason and click restore
    const textarea = screen.getByPlaceholderText(
      /Enter reason for restoring this user/i,
    );
    await user.type(textarea, "Test reason");

    const restoreButton = screen.getByText("Restore User");
    await user.click(restoreButton);

    // ASSERT: onRestore should be called with correct parameters
    await waitFor(() => {
      expect(mockOnRestore).toHaveBeenCalledWith("user-123", "Test reason");
    });
  });

  // Test 6: Success toast shows after restore
  it("should show success toast after successful restore", async () => {
    // ARRANGE: Setup user event and mock successful restore
    const user = userEvent.setup();
    mockOnRestore.mockResolvedValue(undefined);

    // ACT: Render dialog
    render(
      <UserRestoreDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRestore={mockOnRestore}
      />,
      { wrapper },
    );

    // ACT: Click restore button
    const restoreButton = screen.getByText("Restore User");
    await user.click(restoreButton);

    // ASSERT: Success toast should be shown
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "testuser has been restored",
        expect.objectContaining({
          description: "User account reactivated successfully",
        }),
      );
    });
  });

  // Test 7: Error toast shows on failure
  it("should show error toast on restore failure", async () => {
    // ARRANGE: Setup user event and mock failed restore
    const user = userEvent.setup();
    mockOnRestore.mockRejectedValue(new Error("Network error"));

    // ACT: Render dialog
    render(
      <UserRestoreDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRestore={mockOnRestore}
      />,
      { wrapper },
    );

    // ACT: Click restore button
    const restoreButton = screen.getByText("Restore User");
    await user.click(restoreButton);

    // ASSERT: Error toast should be shown
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Failed to restore user",
        expect.objectContaining({
          description: "Network error",
        }),
      );
    });
  });

  // Test 8: Loading state disables buttons and shows spinner
  it("should disable buttons and show spinner during loading", async () => {
    // ARRANGE: Setup user event and mock slow restore
    const user = userEvent.setup();
    mockOnRestore.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 1000)),
    );

    // ACT: Render dialog
    render(
      <UserRestoreDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRestore={mockOnRestore}
      />,
      { wrapper },
    );

    // ACT: Click restore button
    const restoreButton = screen.getByText("Restore User");
    await user.click(restoreButton);

    // ASSERT: Loading state should be visible
    expect(screen.getByText("Restoring...")).toBeInTheDocument();
    const svg = document.querySelector("svg.animate-spin");
    expect(svg).toBeInTheDocument();

    // ASSERT: Buttons should be disabled
    expect(screen.getByText("Cancel")).toBeDisabled();
    expect(screen.getByText("Restoring...")).toBeDisabled();
  });

  // Test 9: Dialog closes after successful restore
  it("should close dialog after successful restore", async () => {
    // ARRANGE: Setup user event and mock successful restore
    const user = userEvent.setup();
    mockOnRestore.mockResolvedValue(undefined);

    // ACT: Render dialog
    render(
      <UserRestoreDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onRestore={mockOnRestore}
      />,
      { wrapper },
    );

    // ACT: Click restore button
    const restoreButton = screen.getByText("Restore User");
    await user.click(restoreButton);

    // ASSERT: onClose should be called after success
    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });
});
