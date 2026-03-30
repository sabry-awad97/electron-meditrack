import type { Location } from "../../prisma/generated/client";
import { BaseDataService } from "./BaseDataService";

/**
 * Location Data Access Service
 *
 * Handles all database operations for Location entities.
 * Manages physical storage locations within branches.
 */
export class LocationDataService extends BaseDataService {
  /**
   * Get all active locations
   */
  async getAllLocations(): Promise<Location[]> {
    this.logOperation("getAllLocations");

    return this.executeWithErrorHandling(
      () =>
        this.prisma.location.findMany({
          where: { isActive: true },
          orderBy: { code: "asc" },
        }),
      "getAllLocations",
    );
  }

  /**
   * Get location by ID
   */
  async getLocationById(id: string): Promise<Location | null> {
    this.logOperation("getLocationById", { id });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.location.findUnique({
          where: { id },
        }),
      "getLocationById",
    );
  }

  /**
   * Get location by code (wrapper for single-branch usage)
   */
  async getLocationByCode(code: string): Promise<Location | null> {
    this.logOperation("getLocationByCode", { code });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.location.findFirst({
          where: { code, isActive: true },
        }),
      "getLocationByCode",
    );
  }

  /**
   * Get locations by type (wrapper for single-branch usage)
   */
  async getLocationsByType(type: string): Promise<Location[]> {
    this.logOperation("getLocationsByType", { type });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.location.findMany({
          where: { type: type as any, isActive: true },
          orderBy: { code: "asc" },
        }),
      "getLocationsByType",
    );
  }

  /**
   * Get locations by zone (wrapper for single-branch usage)
   */
  async getLocationsByZone(zone: string): Promise<Location[]> {
    this.logOperation("getLocationsByZone", { zone });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.location.findMany({
          where: { zone, isActive: true },
          orderBy: { code: "asc" },
        }),
      "getLocationsByZone",
    );
  }
}
