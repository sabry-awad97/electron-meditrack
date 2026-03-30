/**
 * Security Configuration Interface
 */
export interface ISecurityConfig {
  csp: {
    development: string;
    production: string;
  };
  isDevelopment: boolean;
}

/**
 * Security Configuration Class
 * Manages Content Security Policy (CSP) for development and production environments
 */
export class SecurityConfig implements ISecurityConfig {
  private static _instance: SecurityConfig;

  public readonly csp: ISecurityConfig["csp"];
  public readonly isDevelopment: boolean;

  private constructor() {
    this.isDevelopment = process.env.NODE_ENV === "development";

    this.csp = {
      development: this.buildDevelopmentCSP(),
      production: this.buildProductionCSP(),
    };
  }

  public static getInstance(): SecurityConfig {
    if (!SecurityConfig._instance) {
      SecurityConfig._instance = new SecurityConfig();
    }
    return SecurityConfig._instance;
  }

  /**
   * Build development CSP - more permissive for HMR and dev tools
   */
  private buildDevelopmentCSP(): string {
    return [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // unsafe-eval needed for Vite HMR
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob:",
      "connect-src 'self' ws://localhost:* http://localhost:* ws://127.0.0.1:* http://127.0.0.1:*",
      "worker-src 'self' blob:",
    ].join("; ");
  }

  /**
   * Build production CSP - stricter security
   */
  private buildProductionCSP(): string {
    return [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob:",
      "connect-src 'self'",
      "worker-src 'self' blob:",
    ].join("; ");
  }

  /**
   * Get the appropriate CSP string based on environment
   * @param isDevelopment Optional override for environment detection
   * @returns CSP string for current environment
   */
  public getCSP(isDevelopment?: boolean): string {
    const isDev =
      isDevelopment !== undefined ? isDevelopment : this.isDevelopment;
    return isDev ? this.csp.development : this.csp.production;
  }

  /**
   * Validate security configuration
   * @throws Error if configuration is invalid
   */
  public validate(): void {
    if (!this.csp.development || this.csp.development.length === 0) {
      throw new Error("Development CSP is required");
    }
    if (!this.csp.production || this.csp.production.length === 0) {
      throw new Error("Production CSP is required");
    }
    // Validate that production CSP doesn't contain unsafe directives
    if (this.csp.production.includes("'unsafe-eval'")) {
      throw new Error("Production CSP must not contain 'unsafe-eval'");
    }
  }

  /**
   * Get configuration summary for logging
   */
  public getSummary(): Record<string, any> {
    return {
      isDevelopment: this.isDevelopment,
      cspLength: {
        development: this.csp.development.length,
        production: this.csp.production.length,
      },
    };
  }
}

export const securityConfig = SecurityConfig.getInstance();
