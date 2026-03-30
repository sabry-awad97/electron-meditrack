/**
 * @meditrack/hooks
 *
 * Consolidated API hooks for React components
 */

export { orpc } from "./orpc";
export { usePing } from "./usePing";
export { useSystemInfo } from "./useSystemInfo";
export {
  useIPAddress,
  ipAddressQueryKeys,
  ipAddressQueryOptions,
  prefetchIPAddress,
} from "./useIPAddress";
export {
  useDeviceInfo,
  deviceInfoQueryKeys,
  deviceInfoQueryOptions,
  prefetchDeviceInfo,
} from "./useDeviceInfo";
export { useWindowControl } from "./useWindowControl";
export { useCustomers } from "./useCustomers";
export {
  useProducts,
  useProductWithBestBatch,
  useScanProduct,
} from "./useProducts";
export { useUnits, useCreateUnit, useUpdateUnit } from "./useUnits";
export {
  useBatchesByProduct,
  useActiveBatchesByProduct,
  useBatch,
  useAllBatches,
  useExpiringBatches,
} from "./useBatches";
export {
  useCategories,
  useCategory,
  useCategoryByName,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from "./useCategories";
export {
  useBranches,
  useActiveBranches,
  useBranchSelectOptions,
  useBranch,
  useBranchByCode,
  useBranchesByCountry,
  useHeadquarters,
  branchQueryKeys,
  branchQueryOptions,
  activeBranchesQueryOptions,
  branchSelectOptionsQueryOptions,
  prefetchBranches,
  prefetchActiveBranches,
  prefetchBranchSelectOptions,
} from "./useBranches";
export { useLocations, useLocationById } from "./useLocations";
export {
  useCompanies,
  useCompanyById,
  useSearchCompanies,
} from "./useCompanies";
export {
  useHeldTransactions,
  useHeldTransaction,
  useHoldTransaction,
  useResumeTransaction,
  useDeleteHeldTransaction,
} from "./useSales";
export {
  useAuth,
  useLogin,
  useLogout,
  useValidateSession,
  useChangePassword,
  useSetPin,
  useQuickSwitch,
  useRequestPasswordReset,
  useResetPasswordWithToken,
  authQueryKeys,
  sessionQueryOptions,
  prefetchSession,
  getCurrentSession,
} from "./useAuth";
export { usePermissions } from "./usePermissions";
export {
  useUsers,
  useUser,
  useCreateUser,
  useUpdateUser,
  useResetUserPassword,
  useRevokeAllSessions,
  useResetFailedAttempts,
  useArchiveUser,
  useRestoreUser,
  useLockUser,
  useForcePasswordChange,
  useAssignBranch,
  useChangeRole,
  userQueryKeys,
} from "./useUsers";
export { useRoles, useRole, useRoleByName, roleQueryKeys } from "./useRoles";
export {
  useAuditLogs,
  useExportAuditLogsJSON,
  useExportAuditLogsCSV,
  useComplianceReport,
  auditLogQueryKeys,
} from "./useAuditLogs";
export { useActivityLog, activityLogQueryKeys } from "./useActivityLog";
export { useExportAuditTrail } from "./useExportAuditTrail";
export {
  useActiveSessions,
  activeSessionsQueryKeys,
} from "./useActiveSessions";
export {
  useUserLoginHistory,
  loginHistoryQueryKeys,
} from "./useUserLoginHistory";
export {
  useUserHeldTransactions,
  userHeldTransactionsQueryKeys,
} from "./useUserHeldTransactions";
export { useUserEffectivePermissions } from "./useUserEffectivePermissions";
export {
  useActiveUsers,
  useTransferTransactionOwnership,
  type TransferTransactionOwnershipInput,
  type TransferTransactionOwnershipResponse,
} from "./useTransactions";
