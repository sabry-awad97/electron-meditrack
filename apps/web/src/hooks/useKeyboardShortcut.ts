import { useEffect, useRef } from "react";
import { useHeldKeys } from "@tanstack/react-hotkeys";

interface KeyboardShortcutOptions {
  keys: string[];
  onTrigger: () => void;
  enabled?: boolean;
}

/**
 * Hook to handle keyboard shortcuts with multiple keys (e.g., Ctrl+Delete, Insert)
 * Uses TanStack Hotkeys' useHeldKeys for reliable key detection
 *
 * @example
 * // Single key
 * useKeyboardShortcut({
 *   keys: ["Insert"],
 *   onTrigger: () => console.log("Insert pressed")
 * });
 *
 * @example
 * // Multiple keys (all must be pressed)
 * useKeyboardShortcut({
 *   keys: ["Control", "Delete"],
 *   onTrigger: () => console.log("Ctrl+Delete pressed")
 * });
 */
export function useKeyboardShortcut({
  keys,
  onTrigger,
  enabled = true,
}: KeyboardShortcutOptions) {
  const heldKeys = useHeldKeys();
  const keyPressedRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    // Check if all required keys are pressed
    const allKeysPressed = keys.every((key) => heldKeys.includes(key));

    // Trigger on key press (not on hold)
    if (allKeysPressed && !keyPressedRef.current) {
      keyPressedRef.current = true;
      onTrigger();
    } else if (!allKeysPressed) {
      keyPressedRef.current = false;
    }
  }, [heldKeys, keys, onTrigger, enabled]);
}
