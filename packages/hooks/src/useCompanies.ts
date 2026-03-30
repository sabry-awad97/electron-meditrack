import { useQuery } from "@tanstack/react-query";
import { orpc } from "./orpc";
import type { Company } from "@meditrack/schema";

/**
 * Hook to fetch all companies
 */
export function useCompanies() {
  return useQuery<Company[]>({
    queryKey: ["companies"],
    queryFn: async () => {
      const result = await orpc.company.getAll.call();
      return result;
    },
  });
}

/**
 * Hook to fetch company by ID
 */
export function useCompanyById(id: string | null) {
  return useQuery<Company | null>({
    queryKey: ["company", id],
    queryFn: async () => {
      if (!id) return null;
      const result = await orpc.company.getById.call({ id });
      return result;
    },
    enabled: !!id,
  });
}

/**
 * Hook to search companies
 */
export function useSearchCompanies(query: string) {
  return useQuery<Company[]>({
    queryKey: ["companies", "search", query],
    queryFn: async () => {
      if (!query.trim()) return [];
      const result = await orpc.company.search.call({ query });
      return result;
    },
    enabled: query.trim().length > 0,
  });
}
