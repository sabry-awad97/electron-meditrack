import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ChangeRoleDialog } from "../ChangeRoleDialog";
import type { UserRoleEnum } from "@meditrack/schema";

// Mock the hooks
vi.mock("@meditrack/hooks", () => ({
  useRoles: vi.fn(() => ({
    data: [
      {
        id: "role-1",
        name: "ADMIN",
        displayName: "Administrator",
        level: 1,
        isSystem: true,
      },
      {
        id: "role-2",
        name: "MANAGER",
        displayName: "Manager",
        level: 2,
        isSystem: true,
      },
      {
        id: "role-3",
        name: "PHARMACIST",
        displayName: "Pharmacist",
        level: 3,
        isSystem: true,
      },
      {
        id: "role-4",
        name: "CASHIER",
        displayName: "Cashier",
        level: 4,
        isSystem: true,
      },
    ],
    isLoading: false,
  })),
}));

// Mock sonner toast
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("ChangeRoleDialog", () => {
  let queryClient: QueryClient;
  const mockOnClose = vi.fn();
  const mockOnChangeRole = vi.fn();

  const defaultProps = {
    isOpen: true,
    onClose: mockOnClose,
    userId: "user-123",
    username: "john.doe",
    currentRole: "PHARMACIST" as UserRoleEnum,
    currentRoleId: "role-3",
    onChangeRole: mockOnChangeRole,
  };

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    vi.clearAllMocks();
  });

  const renderDialog = (props = {}) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <ChangeRoleDialog {...defaultProps} {...props} />
      </QueryClientProvider>,
    );
  };

  it("renders dialog with title and description", () => {
    renderDialog();

    expect(screen.getByText("Change Role?")).toBeInTheDocument();
    expect(
      screen.getByText(/This will change john.doe's role/),
    ).toBeInTheDocument();
  });

  it("displays role selector with all roles", () => {
    renderDialog();

    const select = screen.getByLabelText("Select Role");
    expect(select).toBeInTheDocument();

    // Check that all roles are present
    expect(screen.getByText("Administrator")).toBeInTheDocument();
    expect(screen.getByText("Manager")).toBeInTheDocument();
    expect(screen.getByText("Pharmacist")).toBeInTheDocument();
    expect(screen.getByText("Cashier")).toBeInTheDocument();
  });

  it("pre-selects current role", () => {
    renderDialog();

    const select = screen.getByLabelText("Select Role") as HTMLSelectElement;
    expect(select.value).toBe("role-3"); // Pharmacist
  });

  it("displays optional reason field", () => {
    renderDialog();

    expect(screen.getByLabelText("Reason (optional)")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Enter reason for role change..."),
    ).toBeInTheDocument();
  });

  it("disables submit button when role is unchanged", () => {
    renderDialog();

    const submitButton = screen.getByRole("button", { name: /Change Role/i });
    expect(submitButton).toBeDisabled();
  });

  it("enables submit button when role is changed", async () => {
    const user = userEvent.setup();
    renderDialog();

    const select = screen.getByLabelText("Select Role");
    await user.selectOptions(select, "role-2"); // Change to Manager

    const submitButton = screen.getByRole("button", { name: /Change Role/i });
    expect(submitButton).toBeEnabled();
  });

  it("calls onChangeRole with correct parameters when submitted", async () => {
    const user = userEvent.setup();
    mockOnChangeRole.mockResolvedValue(undefined);
    renderDialog();

    // Change role
    const select = screen.getByLabelText("Select Role");
    await user.selectOptions(select, "role-2"); // Change to Manager

    // Add reason
    const reasonField = screen.getByLabelText("Reason (optional)");
    await user.type(reasonField, "Promotion");

    // Submit
    const submitButton = screen.getByRole("button", { name: /Change Role/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockOnChangeRole).toHaveBeenCalledWith(
        "user-123",
        "role-2",
        "Promotion",
      );
    });
  });

  it("closes dialog after successful role change", async () => {
    const user = userEvent.setup();
    mockOnChangeRole.mockResolvedValue(undefined);
    renderDialog();

    // Change role
    const select = screen.getByLabelText("Select Role");
    await user.selectOptions(select, "role-2");

    // Submit
    const submitButton = screen.getByRole("button", { name: /Change Role/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  it("displays cancel button", () => {
    renderDialog();

    expect(screen.getByRole("button", { name: /Cancel/i })).toBeInTheDocument();
  });

  it("closes dialog when cancel is clicked", async () => {
    const user = userEvent.setup();
    renderDialog();

    const cancelButton = screen.getByRole("button", { name: /Cancel/i });
    await user.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it("resets form when dialog closes", async () => {
    const user = userEvent.setup();
    const { rerender } = renderDialog();

    // Change role and add reason
    const select = screen.getByLabelText("Select Role");
    await user.selectOptions(select, "role-2");

    const reasonField = screen.getByLabelText("Reason (optional)");
    await user.type(reasonField, "Test reason");

    // Close dialog
    const cancelButton = screen.getByRole("button", { name: /Cancel/i });
    await user.click(cancelButton);

    // Reopen dialog
    rerender(
      <QueryClientProvider client={queryClient}>
        <ChangeRoleDialog {...defaultProps} isOpen={true} />
      </QueryClientProvider>,
    );

    // Check that form is reset
    const selectAfter = screen.getByLabelText(
      "Select Role",
    ) as HTMLSelectElement;
    expect(selectAfter.value).toBe("role-3"); // Back to Pharmacist

    const reasonFieldAfter = screen.getByLabelText(
      "Reason (optional)",
    ) as HTMLTextAreaElement;
    expect(reasonFieldAfter.value).toBe("");
  });
});
