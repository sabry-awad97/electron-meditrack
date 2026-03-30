import type { Unit } from "../../prisma/generated/client";
import { BaseDataService } from "./BaseDataService";

/**
 * Unit Data Access Service
 *
 * Handles all database operations for Unit and UnitConversion entities.
 * Manages pharmaceutical units and their conversion relationships.
 */
export class UnitDataService extends BaseDataService {
  /**
   * Get all units
   */
  async getAllUnits(): Promise<Unit[]> {
    this.logOperation("getAllUnits");

    return this.executeWithErrorHandling(
      () =>
        this.prisma.unit.findMany({
          orderBy: { name: "asc" },
        }),
      "getAllUnits",
    );
  }

  /**
   * Get unit by ID
   */
  async getUnitById(id: string): Promise<Unit | null> {
    this.logOperation("getUnitById", { id });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.unit.findUnique({
          where: { id },
        }),
      "getUnitById",
    );
  }

  /**
   * Get unit by name
   */
  async getUnitByName(name: string): Promise<Unit | null> {
    this.logOperation("getUnitByName", { name });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.unit.findUnique({
          where: { name },
        }),
      "getUnitByName",
    );
  }

  /**
   * Get unit by abbreviation
   */
  async getUnitByAbbreviation(abbreviation: string): Promise<Unit | null> {
    this.logOperation("getUnitByAbbreviation", { abbreviation });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.unit.findUnique({
          where: { abbreviation },
        }),
      "getUnitByAbbreviation",
    );
  }

  /**
   * Create new unit
   */
  async createUnit(
    data: Omit<Unit, "id" | "createdAt" | "updatedAt">,
  ): Promise<Unit> {
    this.logOperation("createUnit", data);

    return this.executeWithErrorHandling(
      () =>
        this.prisma.unit.create({
          data,
        }),
      "createUnit",
    );
  }

  /**
   * Update existing unit
   */
  async updateUnit(
    id: string,
    data: {
      name: string | null;
      description: string | null;
      abbreviation: string | null;
    },
  ): Promise<Unit | null> {
    this.logOperation("updateUnit", { id, data });

    // Filter out null values and only update non-null fields
    const updateData: Partial<Omit<Unit, "id" | "createdAt" | "updatedAt">> =
      {};
    if (data.name !== null) updateData.name = data.name;
    if (data.description !== null) updateData.description = data.description;
    if (data.abbreviation !== null) updateData.abbreviation = data.abbreviation;

    return this.executeWithErrorHandling(async () => {
      try {
        return await this.prisma.unit.update({
          where: { id },
          data: updateData,
        });
      } catch (error: any) {
        if (error.code === "P2025") {
          return null; // Record not found
        }
        throw error;
      }
    }, "updateUnit");
  }

  /**
   * Delete unit
   */
  async deleteUnit(id: string): Promise<boolean> {
    this.logOperation("deleteUnit", { id });

    return this.executeWithErrorHandling(async () => {
      try {
        await this.prisma.unit.delete({
          where: { id },
        });
        return true;
      } catch (error: any) {
        if (error.code === "P2025") {
          return false; // Record not found
        }
        throw error;
      }
    }, "deleteUnit");
  }

  /**
   * Search units by name or abbreviation
   */
  async searchUnits(query: string): Promise<Unit[]> {
    this.logOperation("searchUnits", { query });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.unit.findMany({
          where: {
            OR: [
              {
                name: {
                  contains: query,
                },
              },
              {
                abbreviation: {
                  contains: query,
                },
              },
            ],
          },
          orderBy: { name: "asc" },
        }),
      "searchUnits",
    );
  }
}
