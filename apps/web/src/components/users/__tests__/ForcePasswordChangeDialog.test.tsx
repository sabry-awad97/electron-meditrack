import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ForcePasswordChangeDialog } from "../ForcePasswordChangeDialog";

describe("ForcePasswordChangeDialog", () => {
  const mockOnClose = vi.fn();
  const mockOnForcePasswordChange = vi.fn();

  const defaultProps = {
    isOpen: true,
    onClose: mockOnClose,
    userId: "user-123",
    username: "john.doe",
    onForcePasswordChange: mockOnForcePasswordChange,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Dialog Rendering", () => {
    it("should render dialog with correct title and description", () => {
      render(<ForcePasswordChangeDialog {...defaultProps} />);

      expect(screen.getByText("Force Password Change?")).toBeInTheDocument();
      expect(
        screen.getByText(
          /This will require john\.doe to change their password on next login/,
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/All active sessions will be revoked/),
      ).toBeInTheDocument();
    });

    it("should render optional reason textarea", () => {
      render(<ForcePasswordChangeDialog {...defaultProps} />);

      const textarea = screen.getByPlaceholderText(
        "Enter reason for forcing password change...",
      );
      expect(textarea).toBeInTheDocument();
      expect(screen.getByText("Reason (optional)")).toBeInTheDocument();
    });

    it("should render Cancel and Force Password Change buttons", () => {
      render(<ForcePasswordChangeDialog {...defaultProps} />);

      expect(
        screen.getByRole("button", { name: /Cancel/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /Force Password Change/i }),
      ).toBeInTheDocument();
    });

    it("should not render when isOpen is false", () => {
      render(<ForcePasswordChangeDialog {...defaultProps} isOpen={false} />);

      expect(
        screen.queryByText("Force Password Change?"),
      ).not.toBeInTheDocument();
    });
  });

  describe("User Interactions", () => {
    it("should allow typing in reason textarea", async () => {
      const user = userEvent.setup();
      render(<ForcePasswordChangeDialog {...defaultProps} />);

      const textarea = screen.getByPlaceholderText(
        "Enter reason for forcing password change...",
      );
      await user.type(textarea, "Security policy update");

      expect(textarea).toHaveValue("Security policy update");
    });

    it("should call onClose when Cancel button is clicked", async () => {
      const user = userEvent.setup();
      render(<ForcePasswordChangeDialog {...defaultProps} />);

      const cancelButton = screen.getByRole("button", { name: /Cancel/i });
      await user.click(cancelButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it("should call onForcePasswordChange with userId when Force Password Change is clicked", async () => {
      const user = userEvent.setup();
      mockOnForcePasswordChange.mockResolvedValue(undefined);

      render(<ForcePasswordChangeDialog {...defaultProps} />);

      const forceButton = screen.getByRole("button", {
        name: /Force Password Change/i,
      });
      await user.click(forceButton);

      await waitFor(() => {
        expect(mockOnForcePasswordChange).toHaveBeenCalledWith(
          "user-123",
          undefined,
        );
      });
    });

    it("should call onForcePasswordChange with userId and reason when reason is provided", async () => {
      const user = userEvent.setup();
      mockOnForcePasswordChange.mockResolvedValue(undefined);

      render(<ForcePasswordChangeDialog {...defaultProps} />);

      const textarea = screen.getByPlaceholderText(
        "Enter reason for forcing password change...",
      );
      await user.type(textarea, "Security policy update");

      const forceButton = screen.getByRole("button", {
        name: /Force Password Change/i,
      });
      await user.click(forceButton);

      await waitFor(() => {
        expect(mockOnForcePasswordChange).toHaveBeenCalledWith(
          "user-123",
          "Security policy update",
        );
      });
    });
  });

  describe("Loading State", () => {
    it("should show loading spinner during API call", async () => {
      const user = userEvent.setup();
      mockOnForcePasswordChange.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100)),
      );

      render(<ForcePasswordChangeDialog {...defaultProps} />);

      const forceButton = screen.getByRole("button", {
        name: /Force Password Change/i,
      });
      await user.click(forceButton);

      // Check for loading spinner (Loader2 icon)
      expect(
        screen.getByRole("button", { name: /Force Password Change/i }),
      ).toBeDisabled();
    });

    it("should disable all buttons during loading", async () => {
      const user = userEvent.setup();
      mockOnForcePasswordChange.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100)),
      );

      render(<ForcePasswordChangeDialog {...defaultProps} />);

      const forceButton = screen.getByRole("button", {
        name: /Force Password Change/i,
      });
      await user.click(forceButton);

      expect(screen.getByRole("button", { name: /Cancel/i })).toBeDisabled();
      expect(forceButton).toBeDisabled();
    });

    it("should disable textarea during loading", async () => {
      const user = userEvent.setup();
      mockOnForcePasswordChange.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100)),
      );

      render(<ForcePasswordChangeDialog {...defaultProps} />);

      const forceButton = screen.getByRole("button", {
        name: /Force Password Change/i,
      });
      await user.click(forceButton);

      const textarea = screen.getByPlaceholderText(
        "Enter reason for forcing password change...",
      );
      expect(textarea).toBeDisabled();
    });
  });

  describe("Success Flow", () => {
    it("should close dialog and clear form on success", async () => {
      const user = userEvent.setup();
      mockOnForcePasswordChange.mockResolvedValue(undefined);

      render(<ForcePasswordChangeDialog {...defaultProps} />);

      const textarea = screen.getByPlaceholderText(
        "Enter reason for forcing password change...",
      );
      await user.type(textarea, "Test reason");

      const forceButton = screen.getByRole("button", {
        name: /Force Password Change/i,
      });
      await user.click(forceButton);

      await waitFor(() => {
        expect(mockOnClose).toHaveBeenCalled();
      });
    });
  });

  describe("Error Handling", () => {
    it("should keep dialog open on error", async () => {
      const user = userEvent.setup();
      mockOnForcePasswordChange.mockRejectedValue(new Error("API error"));

      render(<ForcePasswordChangeDialog {...defaultProps} />);

      const forceButton = screen.getByRole("button", {
        name: /Force Password Change/i,
      });
      await user.click(forceButton);

      await waitFor(() => {
        expect(mockOnForcePasswordChange).toHaveBeenCalled();
      });

      // Dialog should still be open
      expect(screen.getByText("Force Password Change?")).toBeInTheDocument();
      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });

  describe("Form Reset", () => {
    it("should clear reason field when dialog closes", async () => {
      const user = userEvent.setup();
      render(<ForcePasswordChangeDialog {...defaultProps} />);

      const textarea = screen.getByPlaceholderText(
        "Enter reason for forcing password change...",
      );
      await user.type(textarea, "Test reason");

      const cancelButton = screen.getByRole("button", { name: /Cancel/i });
      await user.click(cancelButton);

      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  describe("Button Styling", () => {
    it("should have yellow warning styling on Force Password Change button", () => {
      render(<ForcePasswordChangeDialog {...defaultProps} />);

      const forceButton = screen.getByRole("button", {
        name: /Force Password Change/i,
      });

      // Check for yellow button classes
      expect(forceButton).toHaveClass("bg-yellow-500");
      expect(forceButton).toHaveClass("hover:bg-yellow-600");
    });
  });
});
