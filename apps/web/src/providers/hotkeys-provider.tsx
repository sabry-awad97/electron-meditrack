import { HotkeysProvider as TanStackHotkeysProvider } from "@tanstack/react-hotkeys";
import { type ReactNode } from "react";

interface HotkeysProviderProps {
  children: ReactNode;
}

/**
 * Global hotkeys provider with default options
 */
export function HotkeysProvider({ children }: HotkeysProviderProps) {
  return (
    <TanStackHotkeysProvider
      defaultOptions={{
        hotkey: {
          preventDefault: true,
        },
        hotkeySequence: {
          timeout: 1500,
        },
      }}
    >
      {children}
    </TanStackHotkeysProvider>
  );
}
