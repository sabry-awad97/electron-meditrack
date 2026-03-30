import { app } from "electron";
import path from "node:path";
import fs from "node:fs";
import { Logger } from "~/utils/Logger";
import { ConfigurationError, ErrorCodes } from "~/utils/ApplicationError";

/**
 * Database Path Configuration
 * Centralized path management for database and backups
 */
export interface DatabasePaths {
  database: string; // Full path to database file
  backupDir: string; // Directory for backups
  databaseUrl: string; // file:// URL for Prisma
}

/**
 * Database Path Service
 * Single source of truth for all database-related paths
 * Handles environment detection, validation, and fallback mechanisms
 *
 * Architecture:
 * - Separation of Concerns: Path logic isolated from config and business logic
 * - Dependency Inversion: Returns interfaces, not concrete implementations
 * - Fail-Safe: Multiple fallback strategies with validation
 */
export class DatabasePathService {
  private static _instance: DatabasePathService;
  private readonly logger: Logger;

  private constructor() {
    this.logger = new Logger("DatabasePathService");
  }

  public static getInstance(): DatabasePathService {
    if (!DatabasePathService._instance) {
      DatabasePathService._instance = new DatabasePathService();
    }
    return DatabasePathService._instance;
  }

  /**
   * Get database paths with validation and fallback
   *
   * @param customDatabaseUrl - Optional custom database URL from user config
   * @returns Validated database paths
   */
  public getPaths(customDatabaseUrl?: string | null): DatabasePaths {
    // If user provided custom URL, use it
    if (customDatabaseUrl) {
      return this.getCustomPaths(customDatabaseUrl);
    }

    // Otherwise, use environment-appropriate defaults
    const isDev = process.env.NODE_ENV === "development";
    return isDev ? this.getDevPaths() : this.getProdPaths();
  }

  /**
   * Development paths: Database in project folder for easy access
   */
  private getDevPaths(): DatabasePaths {
    // Strategy 1: Navigate up from app path to project root
    // app.getAppPath() returns apps/electron in dev mode
    const appPath = app.getAppPath();
    const projectRoot = path.resolve(appPath, "../..");
    const dbPath = path.join(projectRoot, "packages", "db", "meditrack.db");

    if (this.validatePath(dbPath, "app-path-based")) {
      return this.createPaths(dbPath);
    }

    // Strategy 2: Try process.cwd() (works if launched from project root)
    const cwdPath = path.join(process.cwd(), "packages", "db", "meditrack.db");

    if (this.validatePath(cwdPath, "cwd-based")) {
      return this.createPaths(cwdPath);
    }

    // Strategy 3: Fallback to userData (always works)
    this.logger.warn(
      "Could not resolve dev database in project folder, using userData",
    );
    const userDataPath = path.join(
      app.getPath("userData"),
      "dev",
      "meditrack.db",
    );

    return this.createPaths(userDataPath);
  }

  /**
   * Production paths: Database in OS user data directory
   */
  private getProdPaths(): DatabasePaths {
    const userDataPath = path.join(app.getPath("userData"), "meditrack.db");
    return this.createPaths(userDataPath);
  }

  /**
   * Custom paths: User-provided database URL
   */
  private getCustomPaths(databaseUrl: string): DatabasePaths {
    // Remove file: prefix if present
    const dbPath = databaseUrl.replace(/^file:/, "");

    // Validate custom path
    if (!this.isValidDatabasePath(dbPath)) {
      throw new ConfigurationError(
        `Invalid custom database path: ${dbPath}`,
        ErrorCodes.CONFIG_INVALID_VALUE,
        false,
      );
    }

    return this.createPaths(dbPath);
  }

  /**
   * Create paths object from database file path
   */
  private createPaths(databasePath: string): DatabasePaths {
    const dbDir = path.dirname(databasePath);
    const backupDir = path.join(dbDir, "backups");

    // Ensure directories exist
    this.ensureDirectoryExists(dbDir);
    this.ensureDirectoryExists(backupDir);

    return {
      database: databasePath,
      backupDir,
      databaseUrl: `file:${databasePath}`,
    };
  }

  /**
   * Validate path exists or can be created
   */
  private validatePath(dbPath: string, strategy: string): boolean {
    try {
      const dbDir = path.dirname(dbPath);

      // Check if directory exists or can be created
      if (!fs.existsSync(dbDir)) {
        // Try to create it
        fs.mkdirSync(dbDir, { recursive: true });
      }

      // Verify we can write to the directory
      fs.accessSync(dbDir, fs.constants.W_OK);

      this.logger.debug(`Path validation successful (${strategy}): ${dbPath}`);
      return true;
    } catch (error) {
      this.logger.debug(
        `Path validation failed (${strategy}): ${dbPath}`,
        error,
      );
      return false;
    }
  }

  /**
   * Validate database path format
   */
  private isValidDatabasePath(dbPath: string): boolean {
    // Must be absolute path
    if (!path.isAbsolute(dbPath)) {
      return false;
    }

    // Must end with .db
    if (!dbPath.endsWith(".db")) {
      return false;
    }

    // Parent directory must exist or be creatable
    const dbDir = path.dirname(dbPath);
    try {
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Ensure directory exists, create if needed
   */
  private ensureDirectoryExists(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      this.logger.debug(`Creating directory: ${dirPath}`);
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  /**
   * Get summary for logging (without sensitive data)
   */
  public getSummary(paths: DatabasePaths): Record<string, any> {
    return {
      databaseExists: fs.existsSync(paths.database),
      databaseSize: fs.existsSync(paths.database)
        ? fs.statSync(paths.database).size
        : 0,
      backupDirExists: fs.existsSync(paths.backupDir),
      backupCount: fs.existsSync(paths.backupDir)
        ? fs.readdirSync(paths.backupDir).filter((f) => f.endsWith(".db"))
            .length
        : 0,
    };
  }
}

export const databasePathService = DatabasePathService.getInstance();
