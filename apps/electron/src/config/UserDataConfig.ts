import { app, safeStorage } from "electron";
import path from "node:path";
import fs from "node:fs/promises";
import { ConfigurationError, ErrorCodes } from "~/utils/ApplicationError";

/**
 * User Data Configuration Interface
 * Stores user-specific settings including encrypted database URL
 */
export interface IUserDataConfig {
  database: {
    url: string | null; // Decrypted database URL
  };
  loaded: boolean;
}

/**
 * Persisted Config Structure
 * What gets saved to disk (with encrypted values)
 */
interface PersistedConfig {
  database: {
    encryptedUrl: string | null; // Base64 encoded encrypted buffer
  };
  version: number;
}

/**
 * User Data Configuration Class
 * Manages user-specific configuration stored in OS user data directory
 * Uses Electron's safeStorage for OS-level encryption of sensitive data
 *
 * Pattern follows DatabaseConfig.ts and SecurityConfig.ts:
 * - Singleton with getInstance()
 * - validate() and getSummary() methods
 * - Uses app.getPath('userData') for storage
 */
export class UserDataConfig implements IUserDataConfig {
  private static _instance: UserDataConfig;

  private _databaseUrl: string | null = null;
  private readonly configPath: string;
  private readonly version = 1;
  private isLoaded = false;

  private constructor() {
    // Store config in userData directory (OS-specific location)
    const userDataPath = app.getPath("userData");
    this.configPath = path.join(userDataPath, "config.json");
  }

  public static getInstance(): UserDataConfig {
    if (!UserDataConfig._instance) {
      UserDataConfig._instance = new UserDataConfig();
    }
    return UserDataConfig._instance;
  }

  /**
   * Load configuration from disk
   * Must be called after app.whenReady() to use safeStorage
   */
  public async load(): Promise<void> {
    try {
      // Check if safeStorage is available
      if (!safeStorage.isEncryptionAvailable()) {
        throw new ConfigurationError(
          "Encryption is not available on this system",
          ErrorCodes.CONFIG_ENCRYPTION_FAILED,
          false,
        );
      }

      // Try to read existing config
      try {
        const data = await fs.readFile(this.configPath, "utf-8");
        const persisted: PersistedConfig = JSON.parse(data);

        // Decrypt database URL if present
        if (persisted.database.encryptedUrl) {
          const encryptedBuffer = Buffer.from(
            persisted.database.encryptedUrl,
            "base64",
          );
          const decrypted = safeStorage.decryptString(encryptedBuffer);
          this._databaseUrl = decrypted;
        }

        this.isLoaded = true;
      } catch (error: any) {
        if (error.code === "ENOENT") {
          // File doesn't exist - create it with defaults
          this.isLoaded = true;
          await this.save(); // Save default config (null database URL)
        } else {
          throw new ConfigurationError(
            "Failed to load user configuration",
            ErrorCodes.CONFIG_LOAD_FAILED,
            true,
            error instanceof Error ? error : undefined,
          );
        }
      }
    } catch (error) {
      if (error instanceof ConfigurationError) {
        throw error;
      }
      throw new ConfigurationError(
        "Failed to initialize user configuration",
        ErrorCodes.CONFIG_LOAD_FAILED,
        false,
        error instanceof Error ? error : undefined,
      );
    }
  }

  /**
   * Save configuration to disk with encryption
   */
  public async save(): Promise<void> {
    if (!safeStorage.isEncryptionAvailable()) {
      throw new ConfigurationError(
        "Encryption is not available on this system",
        ErrorCodes.CONFIG_ENCRYPTION_FAILED,
        false,
      );
    }

    try {
      // Ensure config directory exists
      await fs.mkdir(path.dirname(this.configPath), { recursive: true });

      // Encrypt database URL if present
      let encryptedUrl: string | null = null;
      if (this._databaseUrl) {
        const encrypted = safeStorage.encryptString(this._databaseUrl);
        encryptedUrl = encrypted.toString("base64");
      }

      const persisted: PersistedConfig = {
        database: {
          encryptedUrl,
        },
        version: this.version,
      };

      // Atomic write: write to temp file, then rename
      const tempPath = `${this.configPath}.tmp`;
      await fs.writeFile(tempPath, JSON.stringify(persisted, null, 2), "utf-8");
      await fs.rename(tempPath, this.configPath);
    } catch (error) {
      throw new ConfigurationError(
        "Failed to save user configuration",
        ErrorCodes.CONFIG_SAVE_FAILED,
        true,
        error instanceof Error ? error : undefined,
      );
    }
  }

  /**
   * Get database URL (decrypted)
   */
  public get database(): { url: string | null } {
    return {
      url: this._databaseUrl,
    };
  }

  /**
   * Set database URL (will be encrypted on save)
   */
  public async setDatabaseUrl(url: string | null): Promise<void> {
    this._databaseUrl = url;
    await this.save();
  }

  /**
   * Check if config has been loaded
   */
  public get loaded(): boolean {
    return this.isLoaded;
  }

  /**
   * Validate configuration
   * @throws ConfigurationError if configuration is invalid
   */
  public validate(): void {
    if (!this.isLoaded) {
      throw new ConfigurationError(
        "Configuration must be loaded before validation",
        ErrorCodes.CONFIG_VALIDATION_FAILED,
        false,
      );
    }

    // Database URL is optional - if not set, app will use default
    if (this._databaseUrl !== null && typeof this._databaseUrl !== "string") {
      throw new ConfigurationError(
        "Database URL must be a string or null",
        ErrorCodes.CONFIG_INVALID_VALUE,
        false,
      );
    }

    // Validate URL format if present
    if (this._databaseUrl && !this._databaseUrl.startsWith("file:")) {
      throw new ConfigurationError(
        "Database URL must start with 'file:'",
        ErrorCodes.CONFIG_INVALID_VALUE,
        false,
      );
    }
  }

  /**
   * Get configuration summary for logging (without sensitive data)
   */
  public getSummary(): Record<string, any> {
    return {
      version: this.version,
      configPath: this.configPath,
      loaded: this.isLoaded,
      hasDatabaseUrl: this._databaseUrl !== null,
      encryptionAvailable: safeStorage.isEncryptionAvailable(),
    };
  }

  /**
   * Reset configuration to defaults
   */
  public async reset(): Promise<void> {
    this._databaseUrl = null;
    await this.save();
  }
}

// Export singleton instance
export const userDataConfig = UserDataConfig.getInstance();
