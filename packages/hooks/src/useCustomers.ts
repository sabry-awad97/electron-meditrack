import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import type { Customer, CustomerSearchParams } from "@meditrack/schema";
import { orpc } from "./orpc";

/**
 * Hook to fetch customers with optional search filtering
 *
 * @param params - Optional search parameters
 * @returns Query result with customer list
 *
 * @example
 * ```tsx
 * const { data: customers, isLoading } = useCustomers();
 * const { data: filtered } = useCustomers({ query: "John" });
 * ```
 */
export function useCustomers(
  params: CustomerSearchParams | null = null,
): UseQueryResult<Customer[], Error> {
  return useQuery({
    queryKey: ["customers", params],
    queryFn: () => orpc.customers.getAll.call(params),
  });
}
