import { createElectronClient } from "@meditrack/api/client";

/**
 * Get authentication token from localStorage
 */
function getAuthToken(): string | null {
  try {
    return localStorage.getItem("auth_token");
  } catch {
    return null;
  }
}

/**
 * oRPC client instance for the renderer process
 * Provides type-safe communication with the main process
 * Automatically includes auth token from localStorage in all requests
 */
export const orpc = createElectronClient(getAuthToken);
