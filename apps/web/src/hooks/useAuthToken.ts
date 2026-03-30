import { useLocalStorage } from "./useLocalStorage";

/**
 * Hook for managing authentication token in localStorage
 * Provides reactive access to the auth token across components
 */
export function useAuthToken() {
  const [token, setToken, removeToken] = useLocalStorage<string>({
    key: "auth_token",
    initialValue: "",
    serialize: (value) => value, // Store as plain string, not JSON
    deserialize: (value) => value, // Read as plain string, not JSON
  });

  return {
    token: token || null,
    setToken,
    removeToken,
  };
}
