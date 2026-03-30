import { useState, useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useLogout } from "@meditrack/hooks";
import { Button } from "@/components/ui/button";
import { MonoText } from "@/components/primitives";
import { QuickSwitchDialog } from "@/components/auth/QuickSwitchDialog";
import { useAuthToken } from "@/hooks/useAuthToken";
import { useAuth } from "@meditrack/hooks"

/**
 * Profile Dropdown Component
 *
 * Displays user information and provides logout and quick switch functionality.
 * Designed to be placed at the bottom of the sidebar.
 *
 * Architecture:
 * - Uses Zustand auth store for user state
 * - Uses useLogout hook for clean separation of concerns
 * - Dropdown pattern for professional UX
 * - Quick switch dialog for PIN-based user switching
 */

interface ProfileDropdownProps {
  className?: string;
}

export function ProfileDropdown({ className = "" }: ProfileDropdownProps) {
  const navigate = useNavigate();
  const logoutMutation = useLogout();
  const { token, removeToken } = useAuthToken();
  const { user } = useAuth(token || undefined);
  const [isOpen, setIsOpen] = useState(false);
  const [showQuickSwitch, setShowQuickSwitch] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  const handleLogout = async () => {
    if (!token) {
      console.warn("No auth token found");
      navigate({ to: "/login" });
      return;
    }

    try {
      console.log("🚪 Logging out...");
      await logoutMutation.mutateAsync({ token });

      // Clear token
      removeToken();

      console.log("✅ Logout successful");

      // Navigate to login
      navigate({ to: "/login" });
    } catch (error) {
      console.error("❌ Logout failed:", error);
      // Still navigate to login even if API call fails
      removeToken();
      navigate({ to: "/login" });
    }
  };

  if (!user) {
    return null;
  }

  // Get user initials for avatar
  const initials = user?.staff
    ? `${user.staff.firstName[0]}${user.staff.lastName[0]}`.toUpperCase()
    : user?.username.substring(0, 2).toUpperCase() || "??";

  // Get display name
  const displayName = user?.staff
    ? `${user.staff.firstName} ${user.staff.lastName}`
    : user?.username || "Unknown";

  // Get role display
  const roleDisplay =
    user?.userRole?.displayName || user?.userRole?.name || "No Role";

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className="absolute bottom-full left-0 right-0 mb-2 rounded-md border overflow-hidden"
          style={{
            background: "var(--surface)",
            borderColor: "var(--border-color)",
          }}
        >
          {/* User Info Section */}
          <div
            className="p-3 border-b"
            style={{ borderColor: "var(--border-color)" }}
          >
            <div className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1.5 items-center">
              {/* Avatar */}
              <div
                className="row-span-3 w-10 h-10 rounded-full flex items-center justify-center text-[11px] font-bold"
                style={{
                  background: "var(--accent-green)",
                  color: "var(--bg)",
                }}
              >
                {initials}
              </div>

              {/* Name */}
              <MonoText
                as="div"
                size="sm"
                color="primary"
                className="font-medium"
              >
                {displayName}
              </MonoText>

              {/* Role */}
              <MonoText as="div" size="xs" color="muted" className="capitalize">
                {roleDisplay}
              </MonoText>

              {/* Email (if available) */}
              {user?.staff?.email && (
                <MonoText
                  as="div"
                  size="xs"
                  color="muted"
                  className="col-start-2"
                >
                  {user.staff.email}
                </MonoText>
              )}
            </div>
          </div>

          {/* Actions Section */}
          <div className="p-2 space-y-1">
            {/* Quick Switch Button */}
            <Button
              variant="ghost"
              onClick={() => {
                setIsOpen(false);
                setShowQuickSwitch(true);
              }}
              className="w-full justify-start gap-2 px-2 py-1.5 h-auto font-mono text-[10px] text-muted-foreground hover:bg-[rgba(0,229,160,0.1)] hover:text-green-500"
            >
              <span className="text-xs">🔄</span>
              Quick Switch
            </Button>

            {/* Logout Button */}
            <Button
              variant="ghost"
              onClick={handleLogout}
              disabled={logoutMutation.isPending}
              className="w-full justify-start gap-2 px-2 py-1.5 h-auto font-mono text-[10px] text-muted-foreground hover:bg-[rgba(255,71,87,0.1)] hover:text-red-400"
            >
              <span className="text-xs">🚪</span>
              {logoutMutation.isPending ? "Logging out..." : "Logout"}
            </Button>
          </div>
        </div>
      )}

      {/* Profile Button */}
      <Button
        variant="ghost"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full justify-start gap-2 px-2 py-1.5 h-auto font-mono text-[10px] text-muted-foreground hover:bg-[rgba(0,229,160,0.1)] hover:text-green-500"
      >
        {/* Avatar */}
        <div
          className="w-6 h-6 rounded-full flex items-center justify-center text-[8px] font-bold"
          style={{
            background: "var(--accent-green)",
            color: "var(--bg)",
          }}
        >
          {initials}
        </div>

        {/* User Info */}
        <div className="flex-1 text-left overflow-hidden">
          <div
            className="truncate text-[10px]"
            style={{ color: "var(--text-primary)" }}
          >
            {displayName}
          </div>
          <div
            className="truncate text-[8px] capitalize"
            style={{ color: "var(--text-muted)" }}
          >
            {roleDisplay}
          </div>
        </div>

        {/* Dropdown Indicator */}
        <span className="text-[8px]">{isOpen ? "▲" : "▼"}</span>
      </Button>

      {/* Quick Switch Dialog */}
      <QuickSwitchDialog
        open={showQuickSwitch}
        onOpenChange={setShowQuickSwitch}
      />
    </div>
  );
}
