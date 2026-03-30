import { AppConfig, appConfig } from "~/config/AppConfig";
import { DatabaseConfig, databaseConfig } from "~/config/DatabaseConfig";
import { SecurityConfig, securityConfig } from "~/config/SecurityConfig";
import {
  EnvironmentConfig,
  environmentConfig,
} from "~/config/EnvironmentConfig";
import { PathConstants, pathConstants } from "~/utils/PathConstants";
import { UserDataConfig, userDataConfig } from "~/config/UserDataConfig";

/**
 * Configuration Interface
 * Aggregates all application configuration
 */
export interface IConfiguration {
  app: AppConfig;
  database: DatabaseConfig;
  security: SecurityConfig;
  environment: EnvironmentConfig;
  paths: PathConstants;
  userData: UserDataConfig;
}

/**
 * Configuration Class
 * Centralized configuration management that aggregates all config classes
 * Provides unified validation and access to all configuration
 */
export class Configuration implements IConfiguration {
  private static _instance: Configuration;

  public readonly app: AppConfig;
  public readonly database: DatabaseConfig;
  public readonly security: SecurityConfig;
  public readonly environment: EnvironmentConfig;
  public readonly paths: PathConstants;
  public readonly userData: UserDataConfig;

  private constructor() {
    // Aggregate all configuration instances
    this.app = appConfig;
    this.database = databaseConfig;
    this.security = securityConfig;
    this.environment = environmentConfig;
    this.paths = pathConstants;
    this.userData = userDataConfig;
  }

  public static getInstance(): Configuration {
    if (!Configuration._instance) {
      Configuration._instance = new Configuration();
    }
    return Configuration._instance;
  }

  /**
   * Validate all configuration
   * Calls validate() on all config classes that support it
   * @throws Error if any configuration is invalid
   */
  public validate(): void {
    const errors: string[] = [];

    // Validate database configuration
    try {
      this.database.validate();
    } catch (error) {
      errors.push(
        `Database: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    // Validate security configuration
    try {
      this.security.validate();
    } catch (error) {
      errors.push(
        `Security: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    // Validate user data configuration (if loaded)
    if (this.userData.loaded) {
      try {
        this.userData.validate();
      } catch (error) {
        errors.push(
          `UserData: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    // AppConfig, EnvironmentConfig, and PathConstants don't have validate() methods
    // They are simple value holders with no validation requirements

    if (errors.length > 0) {
      throw new Error(
        `Configuration validation failed:\n${errors.map((e) => `  - ${e}`).join("\n")}`,
      );
    }
  }

  /**
   * Get configuration summary for logging
   * Aggregates summaries from all config classes
   */
  public getSummary(): Record<string, any> {
    return {
      app: {
        isDevelopment: this.app.isDevelopment,
        window: this.app.window,
        rpc: this.app.rpc,
      },
      database: this.database.getSummary(),
      security: this.security.getSummary(),
      environment: this.environment.getSummary(),
      userData: this.userData.getSummary(),
      paths: {
        appRoot: this.paths.appRoot,
        mainDist: this.paths.mainDist,
        rendererDist: this.paths.rendererDist,
        preloadPath: this.paths.preloadPath,
      },
    };
  }

  /**
   * Check if running in development mode
   * Convenience method that checks app configuration
   */
  public get isDevelopment(): boolean {
    return this.app.isDevelopment;
  }
}

// Export singleton instance
export const configuration = Configuration.getInstance();
