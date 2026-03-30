import { createPrismaClient } from "@meditrack/db";
import type { PrismaClient } from "@meditrack/db";
import { databaseConfig } from "~/config/DatabaseConfig";
import { Logger } from "~/utils/Logger";
import type { IDatabaseService } from "~/services/interfaces/IDatabaseService";
import { eventBus } from "~/core/EventBus";
import { DatabaseError, ErrorCodes } from "~/utils/ApplicationError";
import { ErrorHandler } from "~/utils/ErrorHandler";
import fs from "node:fs";
import path from "node:path";

/**
 * Database Service
 * Manages database connection, migrations, and backups
 */
export class DatabaseService implements IDatabaseService {
  private prisma: PrismaClient | null = null;
  private backupInterval: NodeJS.Timeout | null = null;
  private readonly logger: Logger;
  private readonly errorHandler: ErrorHandler;

  constructor() {
    this.logger = new Logger("DatabaseService");
    this.errorHandler = new ErrorHandler(this.logger);
  }

  /**
   * Initialize database connection
   */
  public async initialize(): Promise<void> {
    try {
      this.logger.info("Initializing database...");

      // Validate configuration
      databaseConfig.validate();
      this.logger.info("Database configuration validated");
      this.logger.debug("Configuration:", databaseConfig.getSummary());

      // Ensure database directory exists (for SQLite)
      if (databaseConfig.connection.provider === "sqlite") {
        await this.ensureDatabaseDirectory();
      }

      // Initialize Prisma Client with LibSQL adapter
      this.prisma = createPrismaClient(databaseConfig.connection.url);

      // Test connection
      await this.testConnection();

      // Set up automatic backups (for SQLite)
      if (
        databaseConfig.connection.provider === "sqlite" &&
        databaseConfig.backup?.enabled
      ) {
        await this.setupAutomaticBackups();
      }

      this.logger.info("Database initialized successfully");

      // Publish database:initialized event
      eventBus.publish("database:initialized", { timestamp: Date.now() });
    } catch (error) {
      const dbError = new DatabaseError(
        "Failed to initialize database",
        ErrorCodes.DB_INITIALIZATION_FAILED,
        false,
        error instanceof Error ? error : undefined,
      );

      this.errorHandler.handle(dbError, "DatabaseService.initialize");

      // Publish database:error event
      eventBus.publish("database:error", {
        error: dbError,
        timestamp: Date.now(),
      });

      throw dbError;
    }
  }

  /**
   * Get Prisma Client instance
   */
  public getClient(): PrismaClient {
    if (!this.prisma) {
      throw new DatabaseError(
        "Database not initialized. Call initialize() first.",
        ErrorCodes.DB_NOT_INITIALIZED,
        false,
      );
    }
    return this.prisma;
  }

  /**
   * Check if database is initialized
   */
  public isInitialized(): boolean {
    return this.prisma !== null;
  }

  /**
   * Ensure database directory exists
   */
  private async ensureDatabaseDirectory(): Promise<void> {
    const dbPath = databaseConfig.getDatabaseFilePath();
    const dbDir = path.dirname(dbPath);

    if (!fs.existsSync(dbDir)) {
      this.logger.info(`Creating database directory: ${dbDir}`);
      fs.mkdirSync(dbDir, { recursive: true });
    }

    // Also ensure backup directory exists
    if (databaseConfig.backup?.path) {
      if (!fs.existsSync(databaseConfig.backup.path)) {
        this.logger.info(
          `Creating backup directory: ${databaseConfig.backup.path}`,
        );
        fs.mkdirSync(databaseConfig.backup.path, { recursive: true });
      }
    }
  }

  /**
   * Test database connection
   */
  private async testConnection(): Promise<void> {
    if (!this.prisma) return;

    try {
      await this.prisma.$connect();
      this.logger.info("Database connection test successful");
    } catch (error) {
      throw new DatabaseError(
        "Database connection test failed",
        ErrorCodes.DB_CONNECTION_FAILED,
        false,
        error instanceof Error ? error : undefined,
      );
    }
  }

  /**
   * Set up automatic database backups
   */
  private async setupAutomaticBackups(): Promise<void> {
    if (!databaseConfig.backup) return;

    this.logger.info(
      `Setting up automatic backups every ${databaseConfig.backup.interval}ms`,
    );

    // Perform initial backup
    await this.performBackup();

    // Set up periodic backups
    this.backupInterval = setInterval(async () => {
      await this.performBackup();
    }, databaseConfig.backup.interval);
  }

  /**
   * Perform database backup
   */
  private async performBackup(): Promise<void> {
    if (
      !databaseConfig.backup ||
      databaseConfig.connection.provider !== "sqlite"
    ) {
      return;
    }

    try {
      const dbPath = databaseConfig.getDatabaseFilePath();

      // Check if database file exists
      if (!fs.existsSync(dbPath)) {
        this.logger.warn(`Database file not found, skipping backup: ${dbPath}`);
        return;
      }

      const backupDir = databaseConfig.backup.path;
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const backupPath = path.join(backupDir, `backup-${timestamp}.db`);

      // Copy database file
      fs.copyFileSync(dbPath, backupPath);

      this.logger.info(`Database backup created: ${backupPath}`);

      // Clean up old backups
      await this.cleanupOldBackups();
    } catch (error) {
      const backupError = new DatabaseError(
        "Failed to create database backup",
        ErrorCodes.DB_BACKUP_FAILED,
        true,
        error instanceof Error ? error : undefined,
      );
      this.errorHandler.handle(backupError, "DatabaseService.performBackup");
    }
  }

  /**
   * Clean up old backup files
   */
  private async cleanupOldBackups(): Promise<void> {
    if (!databaseConfig.backup) return;

    try {
      const backupDir = databaseConfig.backup.path;

      if (!fs.existsSync(backupDir)) {
        return;
      }

      const files = fs
        .readdirSync(backupDir)
        .filter((file) => file.startsWith("backup-") && file.endsWith(".db"))
        .map((file) => ({
          name: file,
          path: path.join(backupDir, file),
          time: fs.statSync(path.join(backupDir, file)).mtime.getTime(),
        }))
        .sort((a, b) => b.time - a.time);

      // Keep only the most recent backups
      const maxBackups = databaseConfig.backup.maxBackups;
      if (files.length > maxBackups) {
        const filesToDelete = files.slice(maxBackups);
        for (const file of filesToDelete) {
          fs.unlinkSync(file.path);
          this.logger.debug(`Deleted old backup: ${file.name}`);
        }
      }
    } catch (error) {
      this.errorHandler.handle(error, "DatabaseService.cleanupOldBackups");
    }
  }

  /**
   * Manually trigger a backup
   */
  public async backup(): Promise<void> {
    this.logger.info("Manual backup triggered");
    await this.performBackup();
  }

  /**
   * Disconnect from database
   */
  public async disconnect(): Promise<void> {
    this.logger.info("Disconnecting from database...");

    if (this.backupInterval) {
      clearInterval(this.backupInterval);
      this.backupInterval = null;
    }

    if (this.prisma) {
      await this.prisma.$disconnect();
      this.prisma = null;
      this.logger.info("Database disconnected");

      // Publish database:disconnected event
      eventBus.publish("database:disconnected", { timestamp: Date.now() });
    }
  }

  /**
   * Get database statistics
   */
  public async getStatistics(): Promise<{
    size: number;
    backupCount: number;
    lastBackup: Date | null;
  }> {
    const stats = {
      size: 0,
      backupCount: 0,
      lastBackup: null as Date | null,
    };

    try {
      // Get database file size
      if (databaseConfig.connection.provider === "sqlite") {
        const dbPath = databaseConfig.getDatabaseFilePath();
        if (fs.existsSync(dbPath)) {
          stats.size = fs.statSync(dbPath).size;
        }

        // Get backup information
        if (databaseConfig.backup?.path) {
          const backupDir = databaseConfig.backup.path;
          if (fs.existsSync(backupDir)) {
            const backups = fs
              .readdirSync(backupDir)
              .filter(
                (file) => file.startsWith("backup-") && file.endsWith(".db"),
              )
              .map((file) => ({
                path: path.join(backupDir, file),
                time: fs.statSync(path.join(backupDir, file)).mtime,
              }))
              .sort((a, b) => b.time.getTime() - a.time.getTime());

            stats.backupCount = backups.length;
            if (backups.length > 0 && backups[0]) {
              stats.lastBackup = backups[0].time;
            }
          }
        }
      }
    } catch (error) {
      this.errorHandler.handle(error, "DatabaseService.getStatistics");
    }

    return stats;
  }
}
