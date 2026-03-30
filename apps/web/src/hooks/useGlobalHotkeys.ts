import { useHotkey } from "@tanstack/react-hotkeys";
import { useNavigate } from "@tanstack/react-router";

/**
 * Global application hotkeys
 * These work across all pages
 */
export function useGlobalHotkeys() {
  const navigate = useNavigate();

  // Navigation hotkeys
  useHotkey("Mod+1", () => navigate({ to: "/" }));
  useHotkey("Mod+2", () => navigate({ to: "/pos" }));
  useHotkey("Mod+3", () => navigate({ to: "/inventory" }));

  // Quick actions
  useHotkey("Mod+K", () => {
    // This will be handled by individual components
    // Just prevent default here
  });

  useHotkey("Mod+/", () => {
    // Show keyboard shortcuts help
    console.log("Show keyboard shortcuts");
  });
}
