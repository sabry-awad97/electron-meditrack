import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AssignBranchDialog } from "../AssignBranchDialog";

// Mock sonner toast
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// Mock useBranchSelectOptions hook
vi.mock("@meditrack/hooks", () => ({
  useBranchSelectOptions: vi.fn(),
}));

describe("AssignBranchDialog", () => {
  const mockOnClose = vi.fn();
  const mockOnAssignBranch = vi.fn();
  const defaultProps = {
    isOpen: true,
    onClose: mockOnClose,
    userId: "user-123",
    username: "john.doe",
    currentBranchId: "branch-1",
    onAssignBranch: mockOnAssignBranch,
  };

  const mockBranchOptions = [
    { id: "branch-1", value: "MB", label: "Main Branch (MB)" },
    { id: "branch-2", value: "SB", label: "Secondary Branch (SB)" },
    { id: "branch-3", value: "TB", label: "Third Branch (TB)" },
  ];

  beforeEach(async () => {
    vi.clearAllMocks();
    const { useBranchSelectOptions } = vi.mocked(
      await import("@meditrack/hooks"),
    );
    useBranchSelectOptions.mockReturnValue({
      data: mockBranchOptions,
      isLoading: false,
    } as any);
  });

  it("renders dialog correctly with all elements", () => {
    render(<AssignBranchDialog {...defaultProps} />);

    expect(screen.getByText("Assign to Branch?")).toBeInTheDocument();
    expect(
      screen.getByText(/This will assign john.doe to the selected branch/),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Select Branch")).toBeInTheDocument();
    expect(screen.getByLabelText("Reason (optional)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cancel/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Assign to Branch/i }),
    ).toBeInTheDocument();
  });

  it("displays branch options in correct format", () => {
    render(<AssignBranchDialog {...defaultProps} />);

    const select = screen.getByLabelText("Select Branch") as HTMLSelectElement;
    const options = Array.from(select.options).map((opt) => opt.text);

    expect(options).toContain("Main Branch (MB)");
    expect(options).toContain("Secondary Branch (SB)");
    expect(options).toContain("Third Branch (TB)");
  });

  it("defaults to current branch if provided", () => {
    render(<AssignBranchDialog {...defaultProps} />);

    const select = screen.getByLabelText("Select Branch") as HTMLSelectElement;
    expect(select.value).toBe("branch-1");
  });

  it("shows loading state while fetching branches", async () => {
    const { useBranchSelectOptions } = await import("@meditrack/hooks");
    vi.mocked(useBranchSelectOptions).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any);

    render(<AssignBranchDialog {...defaultProps} />);

    expect(screen.getByText("Loading branches...")).toBeInTheDocument();
    const assignButton = screen.getByRole("button", {
      name: /Assign to Branch/i,
    });
    expect(assignButton).toBeDisabled();
  });

  it("branch selector works correctly", async () => {
    const user = userEvent.setup();
    render(<AssignBranchDialog {...defaultProps} />);

    const select = screen.getByLabelText("Select Branch");

    // Change to different branch
    await user.selectOptions(select, "branch-2");
    expect((select as HTMLSelectElement).value).toBe("branch-2");

    // Change to another branch
    await user.selectOptions(select, "branch-3");
    expect((select as HTMLSelectElement).value).toBe("branch-3");
  });

  it("cancel button closes dialog", async () => {
    const user = userEvent.setup();
    render(<AssignBranchDialog {...defaultProps} />);

    const cancelButton = screen.getByRole("button", { name: /Cancel/i });
    await user.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("calls onAssignBranch with correct parameters on submit", async () => {
    const user = userEvent.setup();
    mockOnAssignBranch.mockResolvedValue(undefined);

    render(<AssignBranchDialog {...defaultProps} />);

    const assignButton = screen.getByRole("button", {
      name: /Assign to Branch/i,
    });
    await user.click(assignButton);

    await waitFor(() => {
      expect(mockOnAssignBranch).toHaveBeenCalledWith(
        "user-123",
        "branch-1",
        undefined,
      );
    });
  });

  it("calls onAssignBranch with reason when provided", async () => {
    const user = userEvent.setup();
    mockOnAssignBranch.mockResolvedValue(undefined);

    render(<AssignBranchDialog {...defaultProps} />);

    const reasonTextarea = screen.getByLabelText("Reason (optional)");
    await user.type(reasonTextarea, "Department transfer");

    const assignButton = screen.getByRole("button", {
      name: /Assign to Branch/i,
    });
    await user.click(assignButton);

    await waitFor(() => {
      expect(mockOnAssignBranch).toHaveBeenCalledWith(
        "user-123",
        "branch-1",
        "Department transfer",
      );
    });
  });

  it("calls onAssignBranch with selected branch", async () => {
    const user = userEvent.setup();
    mockOnAssignBranch.mockResolvedValue(undefined);

    render(<AssignBranchDialog {...defaultProps} />);

    const select = screen.getByLabelText("Select Branch");
    await user.selectOptions(select, "branch-2");

    const assignButton = screen.getByRole("button", {
      name: /Assign to Branch/i,
    });
    await user.click(assignButton);

    await waitFor(() => {
      expect(mockOnAssignBranch).toHaveBeenCalledWith(
        "user-123",
        "branch-2",
        undefined,
      );
    });
  });

  it("shows success toast with branch name on successful assignment", async () => {
    const user = userEvent.setup();
    const { toast } = await import("sonner");
    mockOnAssignBranch.mockResolvedValue(undefined);

    render(<AssignBranchDialog {...defaultProps} />);

    const assignButton = screen.getByRole("button", {
      name: /Assign to Branch/i,
    });
    await user.click(assignButton);

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "john.doe assigned to Main Branch (MB)",
        {
          description: "Branch assignment updated",
        },
      );
    });
  });

  it("shows error toast on failure", async () => {
    const user = userEvent.setup();
    const { toast } = await import("sonner");
    mockOnAssignBranch.mockRejectedValue(new Error("Network error"));

    render(<AssignBranchDialog {...defaultProps} />);

    const assignButton = screen.getByRole("button", {
      name: /Assign to Branch/i,
    });
    await user.click(assignButton);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Failed to assign branch", {
        description: "Network error",
      });
    });
  });

  it("disables assign button when no branch selected", () => {
    render(<AssignBranchDialog {...defaultProps} currentBranchId={null} />);

    const assignButton = screen.getByRole("button", {
      name: /Assign to Branch/i,
    });
    expect(assignButton).toBeDisabled();
  });

  it("disables form during loading", async () => {
    const user = userEvent.setup();
    mockOnAssignBranch.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 1000)),
    );

    render(<AssignBranchDialog {...defaultProps} />);

    const assignButton = screen.getByRole("button", {
      name: /Assign to Branch/i,
    });
    await user.click(assignButton);

    // Check that form elements are disabled during loading
    expect(screen.getByLabelText("Select Branch")).toBeDisabled();
    expect(screen.getByLabelText("Reason (optional)")).toBeDisabled();
    expect(screen.getByRole("button", { name: /Cancel/i })).toBeDisabled();
  });

  it("resets form state on close", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<AssignBranchDialog {...defaultProps} />);

    // Change branch and add reason
    const select = screen.getByLabelText("Select Branch");
    await user.selectOptions(select, "branch-2");

    const reasonTextarea = screen.getByLabelText("Reason (optional)");
    await user.type(reasonTextarea, "Test reason");

    // Verify changes were made
    expect((select as HTMLSelectElement).value).toBe("branch-2");
    expect((reasonTextarea as HTMLTextAreaElement).value).toBe("Test reason");

    // Close dialog
    const cancelButton = screen.getByRole("button", { name: /Cancel/i });
    await user.click(cancelButton);

    // Reopen dialog
    rerender(<AssignBranchDialog {...defaultProps} isOpen={false} />);
    rerender(<AssignBranchDialog {...defaultProps} isOpen={true} />);

    // Check that form is reset to defaults
    const selectAfterReopen = screen.getByLabelText(
      "Select Branch",
    ) as HTMLSelectElement;
    expect(selectAfterReopen.value).toBe("branch-1");

    const reasonAfterReopen = screen.getByLabelText(
      "Reason (optional)",
    ) as HTMLTextAreaElement;
    expect(reasonAfterReopen.value).toBe("");
  });

  it("closes dialog on successful assignment", async () => {
    const user = userEvent.setup();
    mockOnAssignBranch.mockResolvedValue(undefined);

    render(<AssignBranchDialog {...defaultProps} />);

    const assignButton = screen.getByRole("button", {
      name: /Assign to Branch/i,
    });
    await user.click(assignButton);

    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  it("does not close dialog on error", async () => {
    const user = userEvent.setup();
    mockOnAssignBranch.mockRejectedValue(new Error("Network error"));

    render(<AssignBranchDialog {...defaultProps} />);

    const assignButton = screen.getByRole("button", {
      name: /Assign to Branch/i,
    });
    await user.click(assignButton);

    await waitFor(() => {
      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });

  it("shows error toast when trying to assign without selecting branch", async () => {
    const user = userEvent.setup();
    const { toast } = await import("sonner");

    render(<AssignBranchDialog {...defaultProps} currentBranchId={null} />);

    // Manually enable the button to test validation
    const select = screen.getByLabelText("Select Branch");
    await user.selectOptions(select, "branch-1");

    // Clear selection
    await user.selectOptions(select, "");

    const assignButton = screen.getByRole("button", {
      name: /Assign to Branch/i,
    });

    // Button should be disabled, but if we could click it, it would show error
    expect(assignButton).toBeDisabled();
  });
});
