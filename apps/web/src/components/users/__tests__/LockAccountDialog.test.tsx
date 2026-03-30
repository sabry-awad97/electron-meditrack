import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LockAccountDialog } from "../LockAccountDialog";

// Mock sonner toast
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("LockAccountDialog", () => {
  const mockOnClose = vi.fn();
  const mockOnLock = vi.fn();
  const defaultProps = {
    isOpen: true,
    onClose: mockOnClose,
    userId: "user-123",
    username: "john.doe",
    onLock: mockOnLock,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders dialog correctly with all elements", () => {
    render(<LockAccountDialog {...defaultProps} />);

    expect(screen.getByText("Lock Account?")).toBeInTheDocument();
    expect(
      screen.getByText(
        /This will lock john.doe's account and prevent login for 24 hours/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Lock Duration")).toBeInTheDocument();
    expect(screen.getByLabelText("Reason (optional)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cancel/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Lock Account/i }),
    ).toBeInTheDocument();
  });

  it("has default duration of 24 hours", () => {
    render(<LockAccountDialog {...defaultProps} />);

    const select = screen.getByLabelText("Lock Duration") as HTMLSelectElement;
    expect(select.value).toBe("24");
  });

  it("duration selector works and updates description", async () => {
    const user = userEvent.setup();
    render(<LockAccountDialog {...defaultProps} />);

    const select = screen.getByLabelText("Lock Duration");

    // Change to 1 hour
    await user.selectOptions(select, "1");
    expect(
      screen.getByText(
        /This will lock john.doe's account and prevent login for 1 hour/,
      ),
    ).toBeInTheDocument();

    // Change to indefinite
    await user.selectOptions(select, "null");
    expect(
      screen.getByText(
        /This will lock john.doe's account and prevent login until manually unlocked/,
      ),
    ).toBeInTheDocument();

    // Change to 1 week
    await user.selectOptions(select, "168");
    expect(
      screen.getByText(
        /This will lock john.doe's account and prevent login for 1 week/,
      ),
    ).toBeInTheDocument();
  });

  it("cancel button closes dialog", async () => {
    const user = userEvent.setup();
    render(<LockAccountDialog {...defaultProps} />);

    const cancelButton = screen.getByRole("button", { name: /Cancel/i });
    await user.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("calls onLock with correct parameters on submit", async () => {
    const user = userEvent.setup();
    mockOnLock.mockResolvedValue(undefined);

    render(<LockAccountDialog {...defaultProps} />);

    const lockButton = screen.getByRole("button", { name: /Lock Account/i });
    await user.click(lockButton);

    await waitFor(() => {
      expect(mockOnLock).toHaveBeenCalledWith("user-123", 24, undefined);
    });
  });

  it("calls onLock with reason when provided", async () => {
    const user = userEvent.setup();
    mockOnLock.mockResolvedValue(undefined);

    render(<LockAccountDialog {...defaultProps} />);

    const reasonTextarea = screen.getByLabelText("Reason (optional)");
    await user.type(reasonTextarea, "Security concern");

    const lockButton = screen.getByRole("button", { name: /Lock Account/i });
    await user.click(lockButton);

    await waitFor(() => {
      expect(mockOnLock).toHaveBeenCalledWith(
        "user-123",
        24,
        "Security concern",
      );
    });
  });

  it("calls onLock with null duration for indefinite", async () => {
    const user = userEvent.setup();
    mockOnLock.mockResolvedValue(undefined);

    render(<LockAccountDialog {...defaultProps} />);

    const select = screen.getByLabelText("Lock Duration");
    await user.selectOptions(select, "null");

    const lockButton = screen.getByRole("button", { name: /Lock Account/i });
    await user.click(lockButton);

    await waitFor(() => {
      expect(mockOnLock).toHaveBeenCalledWith("user-123", null, undefined);
    });
  });

  it("shows success toast with duration on successful lock", async () => {
    const user = userEvent.setup();
    const { toast } = await import("sonner");
    mockOnLock.mockResolvedValue(undefined);

    render(<LockAccountDialog {...defaultProps} />);

    const lockButton = screen.getByRole("button", { name: /Lock Account/i });
    await user.click(lockButton);

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "john.doe's account has been locked",
        {
          description: "Locked for 24 hours",
        },
      );
    });
  });

  it("shows success toast with indefinite duration", async () => {
    const user = userEvent.setup();
    const { toast } = await import("sonner");
    mockOnLock.mockResolvedValue(undefined);

    render(<LockAccountDialog {...defaultProps} />);

    const select = screen.getByLabelText("Lock Duration");
    await user.selectOptions(select, "null");

    const lockButton = screen.getByRole("button", { name: /Lock Account/i });
    await user.click(lockButton);

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "john.doe's account has been locked",
        {
          description: "Locked for indefinite",
        },
      );
    });
  });

  it("shows error toast on failure", async () => {
    const user = userEvent.setup();
    const { toast } = await import("sonner");
    mockOnLock.mockRejectedValue(new Error("Network error"));

    render(<LockAccountDialog {...defaultProps} />);

    const lockButton = screen.getByRole("button", { name: /Lock Account/i });
    await user.click(lockButton);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Failed to lock account", {
        description: "Network error",
      });
    });
  });

  it("disables form during loading", async () => {
    const user = userEvent.setup();
    mockOnLock.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 1000)),
    );

    render(<LockAccountDialog {...defaultProps} />);

    const lockButton = screen.getByRole("button", { name: /Lock Account/i });
    await user.click(lockButton);

    // Check that form elements are disabled during loading
    expect(screen.getByLabelText("Lock Duration")).toBeDisabled();
    expect(screen.getByLabelText("Reason (optional)")).toBeDisabled();
    expect(screen.getByRole("button", { name: /Cancel/i })).toBeDisabled();
  });

  it("resets form state on close", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<LockAccountDialog {...defaultProps} />);

    // Change duration and add reason
    const select = screen.getByLabelText("Lock Duration");
    await user.selectOptions(select, "168");

    const reasonTextarea = screen.getByLabelText("Reason (optional)");
    await user.type(reasonTextarea, "Test reason");

    // Verify changes were made
    expect((select as HTMLSelectElement).value).toBe("168");
    expect((reasonTextarea as HTMLTextAreaElement).value).toBe("Test reason");

    // Close dialog
    const cancelButton = screen.getByRole("button", { name: /Cancel/i });
    await user.click(cancelButton);

    // Reopen dialog
    rerender(<LockAccountDialog {...defaultProps} isOpen={false} />);
    rerender(<LockAccountDialog {...defaultProps} isOpen={true} />);

    // Check that form is reset to defaults
    const selectAfterReopen = screen.getByLabelText(
      "Lock Duration",
    ) as HTMLSelectElement;
    expect(selectAfterReopen.value).toBe("24");

    const reasonAfterReopen = screen.getByLabelText(
      "Reason (optional)",
    ) as HTMLTextAreaElement;
    expect(reasonAfterReopen.value).toBe("");
  });

  it("closes dialog on successful lock", async () => {
    const user = userEvent.setup();
    mockOnLock.mockResolvedValue(undefined);

    render(<LockAccountDialog {...defaultProps} />);

    const lockButton = screen.getByRole("button", { name: /Lock Account/i });
    await user.click(lockButton);

    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  it("does not close dialog on error", async () => {
    const user = userEvent.setup();
    mockOnLock.mockRejectedValue(new Error("Network error"));

    render(<LockAccountDialog {...defaultProps} />);

    const lockButton = screen.getByRole("button", { name: /Lock Account/i });
    await user.click(lockButton);

    await waitFor(() => {
      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });
});
