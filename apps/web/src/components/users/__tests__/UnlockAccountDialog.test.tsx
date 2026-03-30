import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { UnlockAccountDialog } from "../UnlockAccountDialog";
import { toast } from "sonner";

// Mock sonner toast (system boundary - notifications)
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

/**
 * UnlockAccountDialog Component Tests
 *
 * These tests verify the dialog's observable behavior through its public interface.
 * We mock the toast notifications (system boundary) and test how the component
 * responds to different user interactions and async states.
 *
 * Focus: WHAT the dialog does, not HOW it does it.
 */

describe("UnlockAccountDialog", () => {
  let queryClient: QueryClient;
  const mockOnUnlock = vi.fn();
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

  // Test 1: Dialog renders when open
  it("should render dialog when isOpen is true", () => {
    // ARRANGE: Setup dialog props
    const props = {
      isOpen: true,
      onClose: mockOnClose,
      userId: "user-123",
      username: "testuser",
      onUnlock: mockOnUnlock,
    };

    // ACT: Render dialog
    render(<UnlockAccountDialog {...props} />, { wrapper });

    // ASSERT: Dialog content should be visible
    expect(screen.getByText("Unlock Account?")).toBeInTheDocument();
  });

  // Test 2: Dialog shows username in message
  it("should display username in confirmation message", () => {
    // ARRANGE: Setup dialog with specific username
    const props = {
      isOpen: true,
      onClose: mockOnClose,
      userId: "user-123",
      username: "johndoe",
      onUnlock: mockOnUnlock,
    };

    // ACT: Render dialog
    render(<UnlockAccountDialog {...props} />, { wrapper });

    // ASSERT: Username should appear in description
    expect(
      screen.getByText(/This will unlock johndoe's account/i),
    ).toBeInTheDocument();
  });

  // Test 3: Cancel button closes dialog without calling onUnlock
  it("should close dialog without unlocking when Cancel is clicked", async () => {
    // ARRANGE: Setup user event and dialog
    const user = userEvent.setup();
    const props = {
      isOpen: true,
      onClose: mockOnClose,
      userId: "user-123",
      username: "testuser",
      onUnlock: mockOnUnlock,
    };

    render(<UnlockAccountDialog {...props} />, { wrapper });

    // ACT: Click Cancel button
    const cancelButton = screen.getByRole("button", { name: /cancel/i });
    await user.click(cancelButton);

    // ASSERT: onClose should be called, onUnlock should NOT be called
    expect(mockOnClose).toHaveBeenCalledTimes(1);
    expect(mockOnUnlock).not.toHaveBeenCalled();
  });

  // Test 4: Unlock button calls onUnlock with userId
  it("should call onUnlock with userId when Unlock Account is clicked", async () => {
    // ARRANGE: Setup user event and mock successful unlock
    const user = userEvent.setup();
    mockOnUnlock.mockResolvedValue(undefined);

    const props = {
      isOpen: true,
      onClose: mockOnClose,
      userId: "user-123",
      username: "testuser",
      onUnlock: mockOnUnlock,
    };

    render(<UnlockAccountDialog {...props} />, { wrapper });

    // ACT: Click Unlock Account button
    const unlockButton = screen.getByRole("button", {
      name: /unlock account/i,
    });
    await user.click(unlockButton);

    // ASSERT: onUnlock should be called with correct userId
    expect(mockOnUnlock).toHaveBeenCalledWith("user-123");
    expect(mockOnUnlock).toHaveBeenCalledTimes(1);
  });

  // Test 5: Success toast shows after successful unlock
  it("should show success toast after successful unlock", async () => {
    // ARRANGE: Setup user event and mock successful unlock
    const user = userEvent.setup();
    mockOnUnlock.mockResolvedValue(undefined);

    const props = {
      isOpen: true,
      onClose: mockOnClose,
      userId: "user-123",
      username: "testuser",
      onUnlock: mockOnUnlock,
    };

    render(<UnlockAccountDialog {...props} />, { wrapper });

    // ACT: Click Unlock Account button
    const unlockButton = screen.getByRole("button", {
      name: /unlock account/i,
    });
    await user.click(unlockButton);

    // ASSERT: Success toast should be shown with username
    expect(toast.success).toHaveBeenCalledWith(
      "testuser's account has been unlocked",
    );
    expect(mockOnClose).toHaveBeenCalled();
  });

  // Test 6: Error toast shows on failure
  it("should show error toast when unlock fails", async () => {
    // ARRANGE: Setup user event and mock failed unlock
    const user = userEvent.setup();
    const error = new Error("Network error");
    mockOnUnlock.mockRejectedValue(error);

    const props = {
      isOpen: true,
      onClose: mockOnClose,
      userId: "user-123",
      username: "testuser",
      onUnlock: mockOnUnlock,
    };

    render(<UnlockAccountDialog {...props} />, { wrapper });

    // ACT: Click Unlock Account button
    const unlockButton = screen.getByRole("button", {
      name: /unlock account/i,
    });
    await user.click(unlockButton);

    // ASSERT: Error toast should be shown
    expect(toast.error).toHaveBeenCalledWith("Failed to unlock account", {
      description: "Network error",
    });
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  // Test 7: Loading state disables buttons during unlock
  it("should disable buttons during unlock operation", async () => {
    // ARRANGE: Setup user event and mock slow unlock
    const user = userEvent.setup();
    let resolveUnlock: () => void;
    const unlockPromise = new Promise<void>((resolve) => {
      resolveUnlock = resolve;
    });
    mockOnUnlock.mockReturnValue(unlockPromise);

    const props = {
      isOpen: true,
      onClose: mockOnClose,
      userId: "user-123",
      username: "testuser",
      onUnlock: mockOnUnlock,
    };

    render(<UnlockAccountDialog {...props} />, { wrapper });

    // ACT: Click Unlock Account button
    const unlockButton = screen.getByRole("button", {
      name: /unlock account/i,
    });
    await user.click(unlockButton);

    // ASSERT: Both buttons should be disabled during loading
    const cancelButton = screen.getByRole("button", { name: /cancel/i });
    expect(unlockButton).toBeDisabled();
    expect(cancelButton).toBeDisabled();

    // Cleanup: Resolve the promise
    resolveUnlock!();
  });
});
