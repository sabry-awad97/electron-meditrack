import type { PrismaClient } from "@meditrack/db";

/**
 * Database Service Interface
 * Defines the contract for database operations, connection management, and backups
 */
export interface IDatabaseService {
  /**
   * Initialize database connection and set up automatic backups
   * @throws Error if database initialization fails
   */
  initialize(): Promise<void>;

  /**
   * Get the Prisma Client instance
   * @returns PrismaClient instance
   * @throws Error if database is not initialized
   */
  getClient(): PrismaClient;

  /**
   * Check if database is initialized
   * @returns true if database is initialized, false otherwise
   */
  isInitialized(): boolean;

  /**
   * Manually trigger a database backup
   */
  backup(): Promise<void>;

  /**
   * Disconnect from database and clean up resources
   */
  disconnect(): Promise<void>;

  /**
   * Get database statistics including size and backup information
   * @returns Database statistics object
   */
  getStatistics(): Promise<{
    size: number;
    backupCount: number;
    lastBackup: Date | null;
  }>;
}
