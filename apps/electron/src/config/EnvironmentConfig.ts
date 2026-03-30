/**
 * Environment Configuration Interface
 */
export interface IEnvironmentConfig {
  isDevelopment: boolean;
  isProduction: boolean;
  nodeEnv: string;
  platform: NodeJS.Platform;
}

/**
 * Environment Configuration Class
 * Handles environment detection and platform information
 * Separated from PathConstants to follow Single Responsibility Principle
 */
export class EnvironmentConfig implements IEnvironmentConfig {
  private static _instance: EnvironmentConfig;

  public readonly isDevelopment: boolean;
  public readonly isProduction: boolean;
  public readonly nodeEnv: string;
  public readonly platform: NodeJS.Platform;

  private constructor() {
    this.nodeEnv = process.env.NODE_ENV || "production";
    this.isDevelopment = this.nodeEnv === "development";
    this.isProduction = this.nodeEnv === "production";
    this.platform = process.platform;
  }

  public static getInstance(): EnvironmentConfig {
    if (!EnvironmentConfig._instance) {
      EnvironmentConfig._instance = new EnvironmentConfig();
    }
    return EnvironmentConfig._instance;
  }

  /**
   * Check if running on macOS
   */
  public isMacOS(): boolean {
    return this.platform === "darwin";
  }

  /**
   * Check if running on Windows
   */
  public isWindows(): boolean {
    return this.platform === "win32";
  }

  /**
   * Check if running on Linux
   */
  public isLinux(): boolean {
    return this.platform === "linux";
  }

  /**
   * Get configuration summary for logging
   */
  public getSummary(): Record<string, any> {
    return {
      nodeEnv: this.nodeEnv,
      isDevelopment: this.isDevelopment,
      isProduction: this.isProduction,
      platform: this.platform,
    };
  }
}

export const environmentConfig = EnvironmentConfig.getInstance();
