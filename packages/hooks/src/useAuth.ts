import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  UseMutationResult,
  UseQueryResult,
  QueryClient,
} from "@tanstack/react-query";
import type {
  LoginInput,
  LoginResult,
  QuickSwitchResult,
  SessionWithUser,
  SuccessResponse,
} from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Query keys for auth-related queries
 * Use these constants for cache invalidation and prefetching
 */
export const authQueryKeys = {
  all: ["auth"] as const,
  session: (token: string) => ["auth", "session", token] as const,
} as const;

/**
 * Query options for session validation
 * Export for use in route loaders and prefetching
 */
export function sessionQueryOptions(token: string) {
  return {
    queryKey: authQueryKeys.session(token),
    queryFn: () => orpc.auth.validateSession.call({ token }),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
    retry: false, // Don't retry failed session validation
  };
}

/**
 * Prefetch session validation
 * Use in route beforeLoad for optimistic loading
 */
export async function prefetchSession(
  queryClient: QueryClient,
  token: string,
): Promise<void> {
  await queryClient.prefetchQuery(sessionQueryOptions(token));
}

/**
 * Hook to validate a session token
 *
 * @param token - JWT session token
 * @param enabled - Whether to run the query (default: true)
 * @returns Query result with session and user data or null if invalid
 *
 * @example
 * ```tsx
 * const { data: session, isLoading } = useValidateSession(token);
 * if (session) {
 *   console.log("Valid session for user:", session.user.username);
 * }
 * ```
 */
export function useValidateSession(
  token: string,
  enabled = true,
): UseQueryResult<SessionWithUser | null, Error> {
  return useQuery({
    ...sessionQueryOptions(token),
    enabled: enabled && !!token,
  });
}

/**
 * Hook to perform login
 *
 * @returns Mutation result with login function
 *
 * @example
 * ```tsx
 * const loginMutation = useLogin();
 *
 * const handleLogin = async () => {
 *   try {
 *     const result = await loginMutation.mutateAsync({
 *       usernameOrEmail: "admin",
 *       password: "password",
 *       branchId: "branch-id",
 *       deviceInfo: null,
 *     });
 *     console.log("Logged in:", result.user.username);
 *   } catch (error) {
 *     console.error("Login failed:", error);
 *   }
 * };
 * ```
 */
export function useLogin(): UseMutationResult<
  LoginResult,
  Error,
  LoginInput,
  unknown
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: LoginInput) => orpc.auth.login.call(input),
    onSuccess: () => {
      // Invalidate all auth queries to refresh
      queryClient.invalidateQueries({ queryKey: authQueryKeys.all });
    },
  });
}

/**
 * Hook to perform logout
 *
 * @returns Mutation result with logout function
 *
 * @example
 * ```tsx
 * const logoutMutation = useLogout();
 *
 * const handleLogout = async () => {
 *   try {
 *     await logoutMutation.mutateAsync({ token: currentToken });
 *     console.log("Logged out successfully");
 *   } catch (error) {
 *     console.error("Logout failed:", error);
 *   }
 * };
 * ```
 */
export function useLogout(): UseMutationResult<
  SuccessResponse,
  Error,
  { token: string },
  unknown
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ token }: { token: string }) =>
      orpc.auth.logout.call({ token }),
    onSuccess: () => {
      // Invalidate all auth queries
      queryClient.invalidateQueries({ queryKey: authQueryKeys.all });
    },
  });
}

/**
 * Get current session from cache without fetching
 *
 * @param queryClient - TanStack Query client instance
 * @param token - JWT session token
 * @returns Cached session with user data or undefined
 *
 * @example
 * ```tsx
 * const session = getCurrentSession(queryClient, token);
 * if (session) {
 *   console.log("Cached session:", session.user.username);
 * }
 * ```
 */
export function getCurrentSession(
  queryClient: QueryClient,
  token: string,
): SessionWithUser | null | undefined {
  return queryClient.getQueryData<SessionWithUser | null>(
    authQueryKeys.session(token),
  );
}

/**
 * Hook to change password
 *
 * @returns Mutation result with changePassword function
 *
 * @example
 * ```tsx
 * const changePasswordMutation = useChangePassword();
 *
 * const handleChangePassword = async () => {
 *   try {
 *     await changePasswordMutation.mutateAsync({
 *       token: currentToken,
 *       currentPassword: "old123",
 *       newPassword: "New123!",
 *     });
 *     console.log("Password changed successfully");
 *   } catch (error) {
 *     console.error("Password change failed:", error);
 *   }
 * };
 * ```
 */
export function useChangePassword(): UseMutationResult<
  SuccessResponse,
  Error,
  { token: string; currentPassword: string; newPassword: string },
  unknown
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      token: string;
      currentPassword: string;
      newPassword: string;
    }) => orpc.auth.changePassword.call(input),
    onSuccess: () => {
      // Invalidate all auth queries
      queryClient.invalidateQueries({ queryKey: authQueryKeys.all });
    },
  });
}

/**
 * Hook to set PIN for quick switch
 *
 * @returns Mutation result with setPin function
 *
 * @example
 * ```tsx
 * const setPinMutation = useSetPin();
 *
 * const handleSetPin = async () => {
 *   try {
 *     await setPinMutation.mutateAsync({
 *       token: currentToken,
 *       pin: "1234",
 *     });
 *     console.log("PIN set successfully");
 *   } catch (error) {
 *     console.error("Set PIN failed:", error);
 *   }
 * };
 * ```
 */
export function useSetPin(): UseMutationResult<
  SuccessResponse,
  Error,
  { token: string; pin: string },
  unknown
> {
  return useMutation({
    mutationFn: (input: { token: string; pin: string }) =>
      orpc.auth.setPin.call(input),
  });
}

/**
 * Hook to perform quick switch with PIN
 *
 * @returns Mutation result with quickSwitch function
 *
 * @example
 * ```tsx
 * const quickSwitchMutation = useQuickSwitch();
 *
 * const handleQuickSwitch = async () => {
 *   try {
 *     const result = await quickSwitchMutation.mutateAsync({
 *       pin: "1234",
 *       currentToken: oldToken,
 *       branchId: "MAIN",
 *       deviceInfo: { ... },
 *     });
 *     console.log("Switched to:", result.user.username);
 *   } catch (error) {
 *     console.error("Quick switch failed:", error);
 *   }
 * };
 * ```
 */
export function useQuickSwitch(): UseMutationResult<
  QuickSwitchResult,
  Error,
  {
    pin: string;
    currentToken: string;
    branchId: string;
    deviceInfo: {
      deviceId: string | null;
      deviceName: string | null;
      ipAddress: string | null;
      userAgent: string | null;
    } | null;
  },
  unknown
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      pin: string;
      currentToken: string;
      branchId: string;
      deviceInfo: {
        deviceId: string | null;
        deviceName: string | null;
        ipAddress: string | null;
        userAgent: string | null;
      } | null;
    }) => orpc.auth.quickSwitch.call(input),
    onSuccess: () => {
      // Invalidate all auth queries to refresh
      queryClient.invalidateQueries({ queryKey: authQueryKeys.all });
    },
  });
}

/**
 * Hook to request password reset
 *
 * @returns Mutation result with requestPasswordReset function
 *
 * @example
 * ```tsx
 * const requestResetMutation = useRequestPasswordReset();
 *
 * const handleRequestReset = async () => {
 *   try {
 *     const result = await requestResetMutation.mutateAsync({
 *       usernameOrEmail: "admin",
 *     });
 *     console.log("Reset token:", result.data.token);
 *   } catch (error) {
 *     console.error("Request failed:", error);
 *   }
 * };
 * ```
 */
export function useRequestPasswordReset(): UseMutationResult<
  SuccessResponse,
  Error,
  { usernameOrEmail: string },
  unknown
> {
  return useMutation({
    mutationFn: (input: { usernameOrEmail: string }) =>
      orpc.auth.requestPasswordReset.call(input),
  });
}

/**
 * Hook to reset password with token
 *
 * @returns Mutation result with resetPasswordWithToken function
 *
 * @example
 * ```tsx
 * const resetPasswordMutation = useResetPasswordWithToken();
 *
 * const handleResetPassword = async () => {
 *   try {
 *     await resetPasswordMutation.mutateAsync({
 *       token: "reset-token-here",
 *       newPassword: "NewSecure123!",
 *     });
 *     console.log("Password reset successfully");
 *   } catch (error) {
 *     console.error("Reset failed:", error);
 *   }
 * };
 * ```
 */
export function useResetPasswordWithToken(): UseMutationResult<
  SuccessResponse,
  Error,
  { token: string; newPassword: string },
  unknown
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { token: string; newPassword: string }) =>
      orpc.auth.resetPasswordWithToken.call(input),
    onSuccess: () => {
      // Invalidate all auth queries
      queryClient.invalidateQueries({ queryKey: authQueryKeys.all });
    },
  });
}

/**
 * Main authentication hook
 * Provides current user and permissions data from validated session
 *
 * @param token - JWT session token
 * @returns Object with user, permissions, and loading state
 *
 * @example
 * ```tsx
 * const { user, permissions, isLoading, isAuthenticated } = useAuth(token);
 * if (user) {
 *   console.log("Current user:", user.username);
 *   console.log("Role:", user.userRole.name);
 *   console.log("Permissions:", permissions);
 * }
 * ```
 */
export function useAuth(token?: string) {
  const { data: session, isLoading } = useValidateSession(token || "", !!token);

  // Extract user and permissions from session
  const user = session?.user || null;
  const permissions = session?.permissions || [];

  return {
    user,
    session: session || null,
    permissions,
    isLoading,
    isAuthenticated: !!session && !!user,
  };
}
