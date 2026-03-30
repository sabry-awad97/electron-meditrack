import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import { UserArchiveDialog } from "../UserArchiveDialog";
import { toast } from "sonner";

// Mock sonner toast (system boundary - notifications)
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

/**
 * UserArchiveDialog Component Tests
 *
 * These tests verify the dialog's observable behavior through its public interface.
 * We mock the toast notifications (system boundary) and test how the component
 * responds to different user interactions and API states.
 *
 * Focus: WHAT the dialog does, not HOW it does it.
 */

describe("UserArchiveDialog", () => {
  let queryClient: QueryClient;
  const mockOnArchive = vi.fn();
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
      <UserArchiveDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="johndoe"
        onArchive={mockOnArchive}
      />,
      { wrapper },
    );

    // ASSERT: Dialog should be visible with username
    expect(screen.getByText("Archive User?")).toBeInTheDocument();
    expect(screen.getByText(/johndoe/)).toBeInTheDocument();
  });

  // Test 2: Dialog shows warning message about deactivation
  it("should show warning message about deactivation", () => {
    // ARRANGE & ACT: Render dialog
    render(
      <UserArchiveDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onArchive={mockOnArchive}
      />,
      { wrapper },
    );

    // ASSERT: Warning message should be visible
    expect(screen.getByText(/This will deactivate/i)).toBeInTheDocument();
    expect(screen.getByText(/revoke all sessions/i)).toBeInTheDocument();
    expect(screen.getByText(/Audit history preserved/i)).toBeInTheDocument();
  });

  // Test 3: Reason textarea is optional and editable
  it("should allow editing optional reason textarea", async () => {
    // ARRANGE: Setup user event
    const user = userEvent.setup();

    // ACT: Render dialog
    render(
      <UserArchiveDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onArchive={mockOnArchive}
      />,
      { wrapper },
    );

    // ASSERT: Textarea should be present and editable
    const textarea = screen.getByPlaceholderText(
      /Enter reason for archiving this user/i,
    );
    expect(textarea).toBeInTheDocument();

    // ACT: Type in textarea
    await user.type(textarea, "Policy violation");

    // ASSERT: Text should be updated
    expect(textarea).toHaveValue("Policy violation");
  });

  // Test 4: Cancel button closes dialog without calling onArchive
  it("should close dialog without archiving when cancel is clicked", async () => {
    // ARRANGE: Setup user event
    const user = userEvent.setup();

    // ACT: Render dialog
    render(
      <UserArchiveDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onArchive={mockOnArchive}
      />,
      { wrapper },
    );

    // ACT: Click cancel button
    const cancelButton = screen.getByText("Cancel");
    await user.click(cancelButton);

    // ASSERT: onClose should be called, onArchive should not
    expect(mockOnClose).toHaveBeenCalledTimes(1);
    expect(mockOnArchive).not.toHaveBeenCalled();
  });

  // Test 5: Archive button calls onArchive with userId and reason
  it("should call onArchive with userId and reason when archive is clicked", async () => {
    // ARRANGE: Setup user event and mock successful archive
    const user = userEvent.setup();
    mockOnArchive.mockResolvedValue(undefined);

    // ACT: Render dialog
    render(
      <UserArchiveDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onArchive={mockOnArchive}
      />,
      { wrapper },
    );

    // ACT: Type reason and click archive
    const textarea = screen.getByPlaceholderText(
      /Enter reason for archiving this user/i,
    );
    await user.type(textarea, "Test reason");

    const archiveButton = screen.getByText("Archive User");
    await user.click(archiveButton);

    // ASSERT: onArchive should be called with correct parameters
    await waitFor(() => {
      expect(mockOnArchive).toHaveBeenCalledWith("user-123", "Test reason");
    });
  });

  // Test 6: Success toast shows after archive
  it("should show success toast after successful archive", async () => {
    // ARRANGE: Setup user event and mock successful archive
    const user = userEvent.setup();
    mockOnArchive.mockResolvedValue(undefined);

    // ACT: Render dialog
    render(
      <UserArchiveDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onArchive={mockOnArchive}
      />,
      { wrapper },
    );

    // ACT: Click archive button
    const archiveButton = screen.getByText("Archive User");
    await user.click(archiveButton);

    // ASSERT: Success toast should be shown
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "testuser has been archived",
        expect.objectContaining({
          description: "User account deactivated and sessions revoked",
        }),
      );
    });
  });

  // Test 7: Error toast shows on failure
  it("should show error toast on archive failure", async () => {
    // ARRANGE: Setup user event and mock failed archive
    const user = userEvent.setup();
    mockOnArchive.mockRejectedValue(new Error("Network error"));

    // ACT: Render dialog
    render(
      <UserArchiveDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onArchive={mockOnArchive}
      />,
      { wrapper },
    );

    // ACT: Click archive button
    const archiveButton = screen.getByText("Archive User");
    await user.click(archiveButton);

    // ASSERT: Error toast should be shown
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Failed to archive user",
        expect.objectContaining({
          description: "Network error",
        }),
      );
    });
  });

  // Test 8: Error toast shows specific message for "cannot archive self"
  it("should show specific error for cannot archive self", async () => {
    // ARRANGE: Setup user event and mock self-archive error
    const user = userEvent.setup();
    mockOnArchive.mockRejectedValue(new Error("cannot archive self"));

    // ACT: Render dialog
    render(
      <UserArchiveDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onArchive={mockOnArchive}
      />,
      { wrapper },
    );

    // ACT: Click archive button
    const archiveButton = screen.getByText("Archive User");
    await user.click(archiveButton);

    // ASSERT: Specific error toast should be shown
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Cannot archive your own account",
        expect.objectContaining({
          description: "You cannot archive the account you are currently using",
        }),
      );
    });
  });

  // Test 9: Error toast shows specific message for "last admin"
  it("should show specific error for last admin", async () => {
    // ARRANGE: Setup user event and mock last admin error
    const user = userEvent.setup();
    mockOnArchive.mockRejectedValue(new Error("last admin"));

    // ACT: Render dialog
    render(
      <UserArchiveDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onArchive={mockOnArchive}
      />,
      { wrapper },
    );

    // ACT: Click archive button
    const archiveButton = screen.getByText("Archive User");
    await user.click(archiveButton);

    // ASSERT: Specific error toast should be shown
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Cannot archive last admin",
        expect.objectContaining({
          description: "At least one admin user must remain active",
        }),
      );
    });
  });

  // Test 10: Loading state disables buttons and shows spinner
  it("should disable buttons and show spinner during loading", async () => {
    // ARRANGE: Setup user event and mock slow archive
    const user = userEvent.setup();
    mockOnArchive.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 1000)),
    );

    // ACT: Render dialog
    render(
      <UserArchiveDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onArchive={mockOnArchive}
      />,
      { wrapper },
    );

    // ACT: Click archive button
    const archiveButton = screen.getByText("Archive User");
    await user.click(archiveButton);

    // ASSERT: Loading state should be visible
    expect(screen.getByText("Archiving...")).toBeInTheDocument();
    const svg = document.querySelector("svg.animate-spin");
    expect(svg).toBeInTheDocument();

    // ASSERT: Buttons should be disabled
    expect(screen.getByText("Cancel")).toBeDisabled();
    expect(screen.getByText("Archiving...")).toBeDisabled();
  });

  // Test 11: Dialog closes after successful archive
  it("should close dialog after successful archive", async () => {
    // ARRANGE: Setup user event and mock successful archive
    const user = userEvent.setup();
    mockOnArchive.mockResolvedValue(undefined);

    // ACT: Render dialog
    render(
      <UserArchiveDialog
        isOpen={true}
        onClose={mockOnClose}
        userId="user-123"
        username="testuser"
        onArchive={mockOnArchive}
      />,
      { wrapper },
    );

    // ACT: Click archive button
    const archiveButton = screen.getByText("Archive User");
    await user.click(archiveButton);

    // ASSERT: onClose should be called after success
    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });
});
