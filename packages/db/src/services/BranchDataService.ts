import type { Branch } from "../../prisma/generated/client";
import { BaseDataService } from "./BaseDataService";

/**
 * Branch Data Access Service
 *
 * Handles all database operations for Branch entities.
 * Manages pharmacy branch/location information.
 */
export class BranchDataService extends BaseDataService {
  /**
   * Get all branches
   */
  async getAllBranches(): Promise<Branch[]> {
    this.logOperation("getAllBranches");

    return this.executeWithErrorHandling(
      () =>
        this.prisma.branch.findMany({
          orderBy: [
            { isHeadquarters: "desc" }, // Headquarters first
            { name: "asc" },
          ],
        }),
      "getAllBranches",
    );
  }

  /**
   * Get all active branches
   */
  async getActiveBranches(): Promise<Branch[]> {
    this.logOperation("getActiveBranches");

    return this.executeWithErrorHandling(
      () =>
        this.prisma.branch.findMany({
          where: { isActive: true },
          orderBy: [
            { isHeadquarters: "desc" }, // Headquarters first
            { name: "asc" },
          ],
        }),
      "getActiveBranches",
    );
  }

  /**
   * Get branch by ID
   */
  async getBranchById(id: string): Promise<Branch | null> {
    this.logOperation("getBranchById", { id });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.branch.findUnique({
          where: { id },
        }),
      "getBranchById",
    );
  }

  /**
   * Get branch by code
   */
  async getBranchByCode(code: string): Promise<Branch | null> {
    this.logOperation("getBranchByCode", { code });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.branch.findUnique({
          where: { code },
        }),
      "getBranchByCode",
    );
  }

  /**
   * Get branches by country
   */
  async getBranchesByCountry(country: string): Promise<Branch[]> {
    this.logOperation("getBranchesByCountry", { country });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.branch.findMany({
          where: {
            country,
            isActive: true,
          },
          orderBy: [{ isHeadquarters: "desc" }, { name: "asc" }],
        }),
      "getBranchesByCountry",
    );
  }

  /**
   * Get headquarters branch
   */
  async getHeadquarters(): Promise<Branch | null> {
    this.logOperation("getHeadquarters");

    return this.executeWithErrorHandling(
      () =>
        this.prisma.branch.findFirst({
          where: {
            isHeadquarters: true,
            isActive: true,
          },
        }),
      "getHeadquarters",
    );
  }
}
