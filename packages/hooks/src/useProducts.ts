import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseQueryResult, UseMutationResult } from "@tanstack/react-query";
import type {
  ProductWithRelations,
  ProductSearchParams,
  ProductWithBestBatch,
} from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Hook to fetch products with optional search and category filtering
 *
 * @param params - Optional search and filter parameters
 * @returns Query result with product list
 *
 * @example
 * ```tsx
 * const { data: products, isLoading } = useProducts();
 * const { data: filtered } = useProducts({ query: "Aspirin", category: "Pain Relief" });
 * ```
 */
export function useProducts(
  params: ProductSearchParams | null = null,
): UseQueryResult<ProductWithRelations[], Error> {
  return useQuery({
    queryKey: ["products", params],
    queryFn: () => orpc.products.getAll.call(params),
  });
}

/**
 * Hook to fetch product by SKU/barcode with best batch (FEFO)
 * Used for POS scanning - automatically selects batch with earliest expiry
 *
 * @param identifier - SKU, barcode, or product ID
 * @param enabled - Whether the query should run
 * @returns Query result with product and best batch
 *
 * @example
 * ```tsx
 * const { data } = useProductWithBestBatch("6221088010574");
 * if (data) {
 *   const { product, batch } = data;
 * }
 * ```
 */
export function useProductWithBestBatch(
  identifier: string,
  enabled: boolean = true,
): UseQueryResult<ProductWithBestBatch | null, Error> {
  return useQuery({
    queryKey: ["products", "withBestBatch", identifier],
    queryFn: () => orpc.products.getWithBestBatch.call(identifier),
    enabled: enabled && !!identifier,
  });
}

/**
 * Hook to scan product by SKU/barcode with best batch (FEFO)
 * Returns a mutation for on-demand scanning (e.g., when user scans barcode)
 *
 * @returns Mutation result for scanning products
 *
 * @example
 * ```tsx
 * const scanProduct = useScanProduct();
 * const handleScan = async (barcode: string) => {
 *   const result = await scanProduct.mutateAsync(barcode);
 *   if (result) {
 *     const { product, batch } = result;
 *     // Add to cart
 *   }
 * };
 * ```
 */
export function useScanProduct(): UseMutationResult<
  ProductWithBestBatch | null,
  Error,
  string
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (identifier: string) =>
      orpc.products.getWithBestBatch.call(identifier),
    onSuccess: (data, identifier) => {
      // Cache the result for potential reuse
      if (data) {
        queryClient.setQueryData(
          ["products", "withBestBatch", identifier],
          data,
        );
      }
    },
  });
}
