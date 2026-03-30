import type { PrismaClient } from "../../prisma/generated/client";
import type { DatabaseConnection } from "./DatabaseConnection";

/**
 * Base Data Service
 *
 * Provides common functionality for all data access services.
 * Implements error handling, logging, and transaction support.
 */
export abstract class BaseDataService {
  protected prisma: PrismaClient;

  constructor(protected connection: DatabaseConnection) {
    this.prisma = connection.getClient();
  }

  /**
   * Execute operation with error handling
   */
  protected async executeWithErrorHandling<T>(
    operation: () => Promise<T>,
    operationName: string,
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      console.error(`❌ ${operationName} failed:`, error);

      // Handle specific Prisma errors
      if (error && typeof error === "object" && "code" in error) {
        switch (error.code) {
          case "P2002":
            throw new Error(`Unique constraint violation in ${operationName}`);
          case "P2025":
            throw new Error(`Record not found in ${operationName}`);
          case "P2003":
            throw new Error(
              `Foreign key constraint violation in ${operationName}`,
            );
          default:
            throw new Error(`Database error in ${operationName}: ${error}`);
        }
      }

      throw new Error(`Unknown error in ${operationName}: ${error}`);
    }
  }

  /**
   * Execute in transaction
   */
  protected async executeInTransaction<T>(
    fn: (
      prisma: Omit<
        PrismaClient,
        "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends"
      >,
    ) => Promise<T>,
  ): Promise<T> {
    return this.connection.transaction(fn);
  }

  /**
   * Log operation for debugging
   */
  protected logOperation(operation: string, params?: any): void {
    if (process.env.NODE_ENV === "development") {
      console.log(`🔍 ${operation}`, params ? JSON.stringify(params) : "");
    }
  }
}
