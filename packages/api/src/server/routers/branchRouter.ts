import { os } from "@orpc/server";
import { z } from "zod";
import {
  branchSchema,
  branchListSchema,
  branchSelectOptionsSchema,
} from "@meditrack/schema";
import type { BranchDataService } from "@meditrack/db";

/**
 * Branch router factory
 * Creates router with injected BranchDataService
 */
export function createBranchRouter(branchDataService: BranchDataService) {
  return os.router({
    /**
     * Get all branches
     */
    getAll: os
      .output(branchListSchema)
      .handler(async () => branchDataService.getAllBranches()),

    /**
     * Get all active branches
     */
    getActive: os
      .output(branchListSchema)
      .handler(async () => branchDataService.getActiveBranches()),

    /**
     * Get branch by ID
     */
    getById: os
      .input(z.object({ id: z.string() }))
      .output(branchSchema.nullable())
      .handler(async ({ input }) => branchDataService.getBranchById(input.id)),

    /**
     * Get branch by code
     */
    getByCode: os
      .input(z.object({ code: z.string() }))
      .output(branchSchema.nullable())
      .handler(async ({ input }) =>
        branchDataService.getBranchByCode(input.code),
      ),

    /**
     * Get branches by country
     */
    getByCountry: os
      .input(z.object({ country: z.string() }))
      .output(branchListSchema)
      .handler(async ({ input }) =>
        branchDataService.getBranchesByCountry(input.country),
      ),

    /**
     * Get headquarters branch
     */
    getHeadquarters: os
      .output(branchSchema.nullable())
      .handler(async () => branchDataService.getHeadquarters()),

    /**
     * Get branch select options (for dropdowns)
     */
    getSelectOptions: os.output(branchSelectOptionsSchema).handler(async () => {
      const branches = await branchDataService.getActiveBranches();
      return branches.map((branch) => ({
        value: branch.code,
        label: `${branch.name} - ${branch.city}`,
        id: branch.id,
      }));
    }),
  });
}
