import { useQuery } from "@tanstack/react-query";
import { orpc } from "./orpc";
import type { Location } from "@meditrack/schema";

/**
 * Hook to fetch all locations
 */
export function useLocations() {
  return useQuery<Location[]>({
    queryKey: ["locations"],
    queryFn: async () => {
      const result = await orpc.location.getAll.call();
      return result;
    },
  });
}

/**
 * Hook to fetch location by ID
 */
export function useLocationById(id: string | null) {
  return useQuery<Location | null>({
    queryKey: ["location", id],
    queryFn: async () => {
      if (!id) return null;
      const result = await orpc.location.getById.call({ id });
      return result;
    },
    enabled: !!id,
  });
}
