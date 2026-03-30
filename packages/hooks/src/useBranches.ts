import { useQuery } from "@tanstack/react-query";
import { orpc } from "./orpc";

/**
 * Query keys for branch-related queries
 * Use these constants for cache invalidation and prefetching
 */
export const branchQueryKeys = {
  all: ["branches"] as const,
  active: ["branches", "active"] as const,
  selectOptions: ["branches", "selectOptions"] as const,
  byId: (id: string) => ["branches", "byId", id] as const,
  byCode: (code: string) => ["branches", "byCode", code] as const,
  byCountry: (country: string) => ["branches", "byCountry", country] as const,
  headquarters: ["branches", "headquarters"] as const,
} as const;

/**
 * Query options for branches
 * Export for use in route loaders and prefetching
 */
export function branchQueryOptions() {
  return {
    queryKey: branchQueryKeys.all,
    queryFn: () => orpc.branches.getAll.call(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  };
}

export function activeBranchesQueryOptions() {
  return {
    queryKey: branchQueryKeys.active,
    queryFn: () => orpc.branches.getActive.call(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  };
}

export function branchSelectOptionsQueryOptions() {
  return {
    queryKey: branchQueryKeys.selectOptions,
    queryFn: () => orpc.branches.getSelectOptions.call(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  };
}

/**
 * Hook to fetch all branches
 */
export function useBranches() {
  return useQuery(branchQueryOptions());
}

/**
 * Hook to fetch all active branches
 */
export function useActiveBranches() {
  return useQuery(activeBranchesQueryOptions());
}

/**
 * Hook to fetch branch select options (for dropdowns)
 */
export function useBranchSelectOptions() {
  return useQuery(branchSelectOptionsQueryOptions());
}

/**
 * Hook to fetch a single branch by ID
 */
export function useBranch(branchId: string) {
  return useQuery({
    queryKey: branchQueryKeys.byId(branchId),
    queryFn: () => orpc.branches.getById.call({ id: branchId }),
    enabled: !!branchId,
  });
}

/**
 * Hook to fetch a branch by code
 */
export function useBranchByCode(code: string) {
  return useQuery({
    queryKey: branchQueryKeys.byCode(code),
    queryFn: () => orpc.branches.getByCode.call({ code }),
    enabled: !!code,
  });
}

/**
 * Hook to fetch branches by country
 */
export function useBranchesByCountry(country: string) {
  return useQuery({
    queryKey: branchQueryKeys.byCountry(country),
    queryFn: () => orpc.branches.getByCountry.call({ country }),
    enabled: !!country,
  });
}

/**
 * Hook to fetch headquarters branch
 */
export function useHeadquarters() {
  return useQuery({
    queryKey: branchQueryKeys.headquarters,
    queryFn: () => orpc.branches.getHeadquarters.call(),
  });
}

/**
 * Prefetch branches for route loaders
 */
export async function prefetchBranches(queryClient: any) {
  await queryClient.prefetchQuery(branchQueryOptions());
}

/**
 * Prefetch active branches for route loaders
 */
export async function prefetchActiveBranches(queryClient: any) {
  await queryClient.prefetchQuery(activeBranchesQueryOptions());
}

/**
 * Prefetch branch select options for route loaders
 */
export async function prefetchBranchSelectOptions(queryClient: any) {
  await queryClient.prefetchQuery(branchSelectOptionsQueryOptions());
}
