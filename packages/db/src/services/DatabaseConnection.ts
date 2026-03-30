import type { PrismaClient } from "../../prisma/generated/client";
import { createPrismaClient } from "../index";

/**
 * Database Connection Service
 *
 * Manages PrismaClient lifecycle and provides a clean interface
 * for data access services. Implements connection pooling and
 * error handling.
 */
export class DatabaseConnection {
  private client: PrismaClient | null = null;
  private isConnected = false;

  constructor(private databaseUrl: string) {}

  /**
   * Initialize database connection
   */
  async connect(): Promise<void> {
    if (this.isConnected) {
      return;
    }

    try {
      this.client = createPrismaClient(this.databaseUrl);

      // Test connection
      await this.client.$queryRaw`SELECT 1`;

      this.isConnected = true;
      console.log("✅ Database connection established");
    } catch (error) {
      console.error("❌ Database connection failed:", error);
      throw new Error(`Database connection failed: ${error}`);
    }
  }

  /**
   * Get PrismaClient instance
   * @throws Error if not connected
   */
  getClient(): PrismaClient {
    if (!this.client || !this.isConnected) {
      throw new Error("Database not connected. Call connect() first.");
    }
    return this.client;
  }

  /**
   * Close database connection
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.$disconnect();
      this.client = null;
      this.isConnected = false;
      console.log("✅ Database connection closed");
    }
  }

  /**
   * Test database connection
   */
  async testConnection(): Promise<boolean> {
    try {
      if (!this.client) return false;
      await this.client.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Execute in transaction
   */
  async transaction<T>(
    fn: (
      client: Omit<
        PrismaClient,
        "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends"
      >,
    ) => Promise<T>,
  ): Promise<T> {
    const client = this.getClient();
    return client.$transaction(fn);
  }
}

/**
 * Factory function to create database connection
 */
export function createDatabaseConnection(
  databaseUrl: string,
): DatabaseConnection {
  return new DatabaseConnection(databaseUrl);
}
