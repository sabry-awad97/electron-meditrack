import type { Company } from "../../prisma/generated/client";
import { BaseDataService } from "./BaseDataService";

/**
 * Company Data Access Service
 *
 * Handles all database operations for pharmaceutical companies/manufacturers.
 * Provides search, filtering, and CRUD operations.
 */
export class CompanyDataService extends BaseDataService {
  /**
   * Get all active companies
   */
  async getAllCompanies(): Promise<Company[]> {
    this.logOperation("getAllCompanies");

    return this.executeWithErrorHandling(
      () =>
        this.prisma.company.findMany({
          where: { isActive: true },
          orderBy: { name: "asc" },
        }),
      "getAllCompanies",
    );
  }

  /**
   * Get company by ID
   */
  async getCompanyById(id: string): Promise<Company | null> {
    this.logOperation("getCompanyById", { id });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.company.findUnique({
          where: { id },
        }),
      "getCompanyById",
    );
  }

  /**
   * Get company by code
   */
  async getCompanyByCode(code: string): Promise<Company | null> {
    this.logOperation("getCompanyByCode", { code });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.company.findUnique({
          where: { code },
        }),
      "getCompanyByCode",
    );
  }

  /**
   * Get company by name
   */
  async getCompanyByName(name: string): Promise<Company | null> {
    this.logOperation("getCompanyByName", { name });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.company.findUnique({
          where: { name },
        }),
      "getCompanyByName",
    );
  }

  /**
   * Create new company
   */
  async createCompany(
    data: Omit<Company, "id" | "createdAt" | "updatedAt">,
  ): Promise<Company> {
    this.logOperation("createCompany", data);

    return this.executeWithErrorHandling(
      () =>
        this.prisma.company.create({
          data,
        }),
      "createCompany",
    );
  }

  /**
   * Update existing company
   */
  async updateCompany(
    id: string,
    data: Partial<Omit<Company, "id" | "createdAt" | "updatedAt">>,
  ): Promise<Company | null> {
    this.logOperation("updateCompany", { id, data });

    return this.executeWithErrorHandling(async () => {
      try {
        return await this.prisma.company.update({
          where: { id },
          data,
        });
      } catch (error: any) {
        if (error.code === "P2025") {
          return null; // Record not found
        }
        throw error;
      }
    }, "updateCompany");
  }

  /**
   * Soft delete company (mark as inactive)
   */
  async deleteCompany(id: string): Promise<boolean> {
    this.logOperation("deleteCompany", { id });

    return this.executeWithErrorHandling(async () => {
      try {
        await this.prisma.company.update({
          where: { id },
          data: { isActive: false },
        });
        return true;
      } catch (error: any) {
        if (error.code === "P2025") {
          return false; // Record not found
        }
        throw error;
      }
    }, "deleteCompany");
  }

  /**
   * Search companies by name (case-insensitive)
   */
  async searchCompanies(query: string): Promise<Company[]> {
    this.logOperation("searchCompanies", { query });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.company.findMany({
          where: {
            isActive: true,
            OR: [
              {
                name: {
                  contains: query,
                },
              },
              {
                code: {
                  contains: query,
                },
              },
            ],
          },
          orderBy: { name: "asc" },
        }),
      "searchCompanies",
    );
  }

  /**
   * Get companies by country
   */
  async getCompaniesByCountry(country: string): Promise<Company[]> {
    this.logOperation("getCompaniesByCountry", { country });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.company.findMany({
          where: {
            isActive: true,
            country: {
              equals: country,
            },
          },
          orderBy: { name: "asc" },
        }),
      "getCompaniesByCountry",
    );
  }
}
