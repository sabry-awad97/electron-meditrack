import { databasePathService } from "~/services/DatabasePathService";
import type { DatabasePaths } from "~/services/DatabasePathService";

/**
 * Database Configuration Interface
 */
export interface IDatabaseConfig {
  connection: {
    url: string;
    provider: "sqlite";
    timeout: number;
  };
  logging: {
    enabled: boolean;
    slowQueryThreshold: number;
  };
  backup: {
    enabled: boolean;
    path: string;
    interval: number;
    maxBackups: number;
  };
}

/**
 * Database Configuration Class
 * Configuration for desktop SQLite database
 * Uses DatabasePathService for path resolution
 */
export class DatabaseConfig implements IDatabaseConfig {
  private static _instance: DatabaseConfig;

  public readonly connection: IDatabaseConfig["connection"];
  public readonly logging: IDatabaseConfig["logging"];
  public readonly backup: IDatabaseConfig["backup"];
  private paths: DatabasePaths;

  private constructor() {
    const isDevelopment = process.env.NODE_ENV === "development";

    // Get paths from centralized service (will be updated when user config loads)
    this.paths = databasePathService.getPaths();

    this.connection = {
      url: this.paths.databaseUrl,
      provider: "sqlite",
      timeout: 5000,
    };

    this.logging = {
      enabled: isDevelopment,
      slowQueryThreshold: 1000,
    };

    this.backup = {
      enabled: true,
      path: this.paths.backupDir,
      interval: 3600000, // 1 hour
      maxBackups: 10,
    };
  }

  public static getInstance(): DatabaseConfig {
    if (!DatabaseConfig._instance) {
      DatabaseConfig._instance = new DatabaseConfig();
    }
    return DatabaseConfig._instance;
  }

  /**
   * Update paths (called when user config loads with custom database URL)
   */
  public updatePaths(customDatabaseUrl?: string | null): void {
    this.paths = databasePathService.getPaths(customDatabaseUrl);
    (this.connection as any).url = this.paths.databaseUrl;
    (this.backup as any).path = this.paths.backupDir;
  }

  public getDatabaseFilePath(): string {
    return this.paths.database;
  }

  public validate(): void {
    if (!this.connection.url) {
      throw new Error("Database URL is required");
    }
    if (this.connection.timeout < 0) {
      throw new Error("Database timeout must be positive");
    }
    if (this.logging.slowQueryThreshold < 0) {
      throw new Error("Slow query threshold must be positive");
    }
    if (this.backup.interval < 0) {
      throw new Error("Backup interval must be positive");
    }
    if (this.backup.maxBackups < 1) {
      throw new Error("Max backups must be at least 1");
    }
  }

  public getSummary(): Record<string, any> {
    return {
      provider: this.connection.provider,
      timeout: this.connection.timeout,
      logging: this.logging,
      backup: {
        enabled: this.backup.enabled,
        interval: this.backup.interval,
        maxBackups: this.backup.maxBackups,
      },
    };
  }
}

export const databaseConfig = DatabaseConfig.getInstance();
