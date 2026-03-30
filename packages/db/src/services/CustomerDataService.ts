import type { Customer, PhoneNumber } from "../../prisma/generated/client";
import { BaseDataService } from "./BaseDataService";

/**
 * Customer with relations included
 */
export type CustomerWithRelations = Customer & {
  phoneNumbers: PhoneNumber[];
};

/**
 * Customer Data Access Service
 *
 * Handles all database operations for Customer entities.
 * Manages customer information and branch-specific data.
 */
export class CustomerDataService extends BaseDataService {
  /**
   * Get customers with optional search filtering
   * This method matches the expected interface from the router
   */
  async getCustomers(
    params: { query: string | null } | null,
  ): Promise<CustomerWithRelations[]> {
    this.logOperation("getCustomers", params);

    return this.executeWithErrorHandling(
      () =>
        this.prisma.customer.findMany({
          where: {
            isActive: true,
            ...(params?.query && {
              OR: [
                {
                  name: {
                    contains: params.query,
                  },
                },
                {
                  email: {
                    contains: params.query,
                  },
                },
                {
                  phoneNumbers: {
                    some: {
                      number: {
                        contains: params.query,
                      },
                    },
                  },
                },
              ],
            }),
          },
          include: {
            phoneNumbers: true,
          },
          orderBy: { name: "asc" },
        }),
      "getCustomers",
    );
  }

  /**
   * Get customer by ID
   */
  async getCustomerById(id: string): Promise<CustomerWithRelations | null> {
    this.logOperation("getCustomerById", { id });

    return this.executeWithErrorHandling(
      () =>
        this.prisma.customer.findUnique({
          where: { id },
          include: {
            phoneNumbers: true,
          },
        }),
      "getCustomerById",
    );
  }
}
