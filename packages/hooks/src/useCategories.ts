import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "./orpc";
import type { Category } from "@meditrack/schema";

/**
 * Hook to fetch all categories
 */
export function useCategories() {
  return useQuery({
    queryKey: ["categories", "all"],
    queryFn: () => orpc.categories.getAll.call(),
  });
}

/**
 * Hook to fetch a single category by ID
 */
export function useCategory(categoryId: string) {
  return useQuery({
    queryKey: ["categories", categoryId],
    queryFn: () => orpc.categories.getById.call(categoryId),
    enabled: !!categoryId,
  });
}

/**
 * Hook to fetch a category by name
 */
export function useCategoryByName(name: string) {
  return useQuery({
    queryKey: ["categories", "name", name],
    queryFn: () => orpc.categories.getByName.call(name),
    enabled: !!name,
  });
}

/**
 * Hook to create a new category
 */
export function useCreateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Omit<Category, "id" | "createdAt" | "updatedAt">) =>
      orpc.categories.create.call(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

/**
 * Hook to update an existing category
 */
export function useUpdateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<Omit<Category, "id" | "createdAt">>;
    }) => orpc.categories.update.call({ id, data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

/**
 * Hook to delete a category
 */
export function useDeleteCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => orpc.categories.delete.call(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}
