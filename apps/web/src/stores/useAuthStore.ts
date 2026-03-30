import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import type { Session } from "@meditrack/schema";

interface AuthState {
  // State
  session: Session | null;
  token: string | null;

  // Actions
  setSession: (session: Session | null, token: string | null) => void;
  clearSession: () => void;
}

/**
 * Auth Store - Simple session state management
 *
 * Works alongside TanStack Query:
 * - TanStack Query handles API calls and caching
 * - Zustand stores the current session for easy access
 * - No complex logic, just state management
 *
 * Usage:
 * ```tsx
 * const { session, setSession } = useAuthStore();
 *
 * // After login/quick switch
 * setSession(result.session, result.token);
 *
 * // Access current user
 * const currentBranchId = session?.branchId;
 * ```
 */
export const useAuthStore = create<AuthState>()(
  immer((set) => ({
    // Initial state
    session: null,
    token: null,

    // Set session and token (after login/quick switch)
    setSession: (session, token) =>
      set((state) => {
        state.session = session;
        state.token = token;
      }),

    // Clear session (after logout)
    clearSession: () =>
      set((state) => {
        state.session = null;
        state.token = null;
      }),
  })),
);
