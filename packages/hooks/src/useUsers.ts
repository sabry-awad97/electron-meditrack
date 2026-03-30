import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import type {
  CreateUserInput,
  GetUsersFilters,
  UpdateUserData,
  User,
} from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Hook to fetch users with optional filters
 *
 * @param filters - Optional filters for users
 * @returns Query result with user list
 *
 * @example
 * ```tsx
 * const { data: users, isLoading } = useUsers({
 *   isActive: true,
 *   roleId: "role-123",
 * });
 * ```
 */
export function useUsers(
  filters: GetUsersFilters = {
    isActive: null,
    roleId: null,
    staffId: null,
    search: null,
  },
): UseQueryResult<User[], Error> {
  return useQuery({
    queryKey: ["users", filters],
    queryFn: () => orpc.users.getAll.call(filters),
  });
}

/**
 * Hook to fetch a single user by ID
 *
 * @param userId - User ID to fetch
 * @returns Query result with user data
 *
 * @example
 * ```tsx
 * const { data: user, isLoading } = useUser("user-123");
 * ```
 */
export function useUser(userId: string): UseQueryResult<User, Error> {
  return useQuery({
    queryKey: ["users", userId],
    queryFn: () => orpc.users.getById.call({ id: userId }),
    enabled: !!userId,
  });
}

/**
 * Hook to create a new user
 *
 * @returns Mutation for creating a user
 *
 * @example
 * ```tsx
 * const createUser = useCreateUser();
 * await createUser.mutateAsync({
 *   username: "john.doe",
 *   password: "SecurePass123!",
 *   roleId: "role-123",
 *   staffId: "staff-456",
 *   pin: "1234",
 *   mustChangePassword: true,
 *   isActive: true,
 * });
 * ```
 */
export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateUserInput) => orpc.users.create.call(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

/**
 * Hook to update an existing user
 *
 * @returns Mutation for updating a user
 *
 * @example
 * ```tsx
 * const updateUser = useUpdateUser();
 * await updateUser.mutateAsync({
 *   id: "user-123",
 *   data: {
 *     username: "john.doe.updated",
 *     roleId: "new-role-id",
 *     isActive: false,
 *   },
 * });
 * ```
 */
export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserData }) =>
      orpc.users.update.call({ id, data }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["users", variables.id] });
    },
  });
}

/**
 * Hook to reset a user's password (admin function)
 *
 * @returns Mutation for resetting password
 *
 * @example
 * ```tsx
 * const resetPassword = useResetUserPassword();
 * await resetPassword.mutateAsync({
 *   userId: "user-123",
 *   newPassword: "NewSecurePass123!",
 * });
 * ```
 */
export function useResetUserPassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { userId: string; newPassword: string }) =>
      orpc.users.resetPassword.call(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["users", variables.userId] });
    },
  });
}

/**
 * Hook to revoke all sessions for a user
 *
 * @returns Mutation for revoking all sessions
 *
 * @example
 * ```tsx
 * const revokeAllSessions = useRevokeAllSessions();
 * await revokeAllSessions.mutateAsync({
 *   userId: "user-123",
 *   reason: "Security concern",
 * });
 * ```
 */
export function useRevokeAllSessions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { userId: string; reason: string | null }) =>
      orpc.users.revokeAllSessions.call(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["users", variables.userId] });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
  });
}

/**
 * Hook to reset failed login attempts and unlock a user account
 *
 * @returns Mutation for resetting failed attempts
 *
 * @example
 * ```tsx
 * const resetFailedAttempts = useResetFailedAttempts();
 * await resetFailedAttempts.mutateAsync({
 *   userId: "user-123",
 * });
 * ```
 */
export function useResetFailedAttempts() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { userId: string }) =>
      orpc.users.resetFailedAttempts.call(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["users", variables.userId] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

/**
 * Hook to archive a user (soft delete)
 *
 * @returns Mutation for archiving a user
 *
 * @example
 * ```tsx
 * const archiveUser = useArchiveUser();
 * await archiveUser.mutateAsync({
 *   userId: "user-123",
 *   reason: "Employee left company",
 * });
 * ```
 */
export function useArchiveUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { userId: string; reason: string | null }) =>
      orpc.users.archiveUser.call(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["users", variables.userId] });
    },
  });
}

/**
 * Hook to restore an archived user
 *
 * @returns Mutation for restoring a user
 *
 * @example
 * ```tsx
 * const restoreUser = useRestoreUser();
 * await restoreUser.mutateAsync({
 *   userId: "user-123",
 *   reason: "Employee returned",
 * });
 * ```
 */
export function useRestoreUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { userId: string; reason: string | null }) =>
      orpc.users.restoreUser.call(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["users", variables.userId] });
    },
  });
}

/**
 * Hook to force a user to change their password on next login
 *
 * @returns Mutation for forcing password change
 *
 * @example
 * ```tsx
 * const forcePasswordChange = useForcePasswordChange();
 * await forcePasswordChange.mutateAsync({
 *   userId: "user-123",
 *   reason: "Security policy update",
 * });
 * ```
 */
export function useForcePasswordChange() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { userId: string; reason: string | null }) =>
      orpc.users.forcePasswordChange.call(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["users", variables.userId] });
    },
  });
}

/**
 * Hook to lock a user account
 *
 * @returns Mutation for locking a user account
 *
 * @example
 * ```tsx
 * const lockUser = useLockUser();
 * await lockUser.mutateAsync({
 *   userId: "user-123",
 *   durationHours: 24,
 *   reason: "Security concern",
 * });
 * ```
 */
export function useLockUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      userId: string;
      durationHours: number | null;
      reason: string | null;
    }) => orpc.users.lockUser.call(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["users", variables.userId] });
    },
  });
}

/**
 * Hook to change a user's role
 *
 * @returns Mutation for changing a user's role
 *
 * @example
 * ```tsx
 * const changeRole = useChangeRole();
 * await changeRole.mutateAsync({
 *   userId: "user-123",
 *   newRoleId: "role-456",
 *   reason: "Promotion to manager",
 * });
 * ```
 */
export function useChangeRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      userId: string;
      newRoleId: string;
      reason: string | null;
    }) => orpc.users.changeUserRole.call(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["users", variables.userId] });
    },
  });
}

/**
 * Hook to assign a user to a branch
 *
 * @returns Mutation for assigning a user to a branch
 *
 * @example
 * ```tsx
 * const assignBranch = useAssignBranch();
 * await assignBranch.mutateAsync({
 *   userId: "user-123",
 *   newBranchId: "branch-456",
 *   reason: "Department transfer",
 * });
 * ```
 */
export function useAssignBranch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      userId: string;
      newBranchId: string;
      reason: string | null;
    }) => orpc.users.assignUserToBranch.call(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["users", variables.userId] });
    },
  });
}

/**
 * Query keys for users
 * Used for cache invalidation and prefetching
 */
export const userQueryKeys = {
  all: ["users"] as const,
  lists: () => [...userQueryKeys.all, "list"] as const,
  list: (filters: GetUsersFilters) =>
    [...userQueryKeys.lists(), filters] as const,
  details: () => [...userQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...userQueryKeys.details(), id] as const,
};
