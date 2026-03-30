import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseQueryResult, UseMutationResult } from "@tanstack/react-query";
import type { Unit, CreateUnitInput, UpdateUnitInput } from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Hook to fetch all units
 *
 * @returns Query result with unit list
 *
 * @example
 * ```tsx
 * const { data: units, isLoading } = useUnits();
 * ```
 */
export function useUnits(): UseQueryResult<Unit[], Error> {
  return useQuery({
    queryKey: ["units"],
    queryFn: () => orpc.units.getAll.call(),
  });
}

/**
 * Hook to create a new unit
 *
 * @returns Mutation result for creating a unit
 *
 * @example
 * ```tsx
 * const createUnit = useCreateUnit();
 * createUnit.mutate({ name: "Bottle", abbreviation: "btl" });
 * ```
 */
export function useCreateUnit(): UseMutationResult<
  Unit,
  Error,
  CreateUnitInput
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateUnitInput) => orpc.units.create.call(input),
    onSuccess: () => {
      // Invalidate units query to refetch
      queryClient.invalidateQueries({ queryKey: ["units"] });
    },
  });
}

/**
 * Hook to update an existing unit
 *
 * @returns Mutation result for updating a unit
 *
 * @example
 * ```tsx
 * const updateUnit = useUpdateUnit();
 * updateUnit.mutate({ id: "unit-1", name: "Updated Name" });
 * ```
 */
export function useUpdateUnit(): UseMutationResult<
  Unit | null,
  Error,
  UpdateUnitInput
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateUnitInput) => {
      const { id, ...data } = input;
      return orpc.units.update.call({ id, data });
    },
    onSuccess: () => {
      // Invalidate units query to refetch
      queryClient.invalidateQueries({ queryKey: ["units"] });
    },
  });
}
