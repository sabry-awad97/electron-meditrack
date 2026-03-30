import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Path Constants Class
 * Centralized path resolution for the Electron application
 * Handles only path calculations - environment detection moved to EnvironmentConfig
 */
export class PathConstants {
  private static _instance: PathConstants;

  public readonly dirname: string;
  public readonly appRoot: string;
  public readonly mainDist: string;
  public readonly rendererDist: string;
  public readonly preloadPath: string;
  public readonly publicDir: string;

  private constructor() {
    // Get the current directory from the module URL
    // After build, all files are bundled into dist-electron/main.js
    // So __dirname will be dist-electron/
    this.dirname = path.dirname(fileURLToPath(import.meta.url));

    // The dirname IS the dist-electron folder after build
    this.mainDist = this.dirname;

    // App root is one level up from dist-electron
    this.appRoot = path.join(this.mainDist, "..");

    // Other directories
    this.rendererDist = path.join(this.appRoot, "dist");
    this.publicDir = path.join(this.appRoot, "public");

    // Preload script path (built as preload.mjs by vite-plugin-electron)
    this.preloadPath = path.join(this.mainDist, "preload.mjs");
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): PathConstants {
    if (!PathConstants._instance) {
      PathConstants._instance = new PathConstants();
    }
    return PathConstants._instance;
  }

  /**
   * Get the public directory based on environment
   * @param isDevelopment Whether running in development mode
   * @returns Path to public directory (publicDir in dev, rendererDist in prod)
   */
  public getPublicDir(isDevelopment: boolean): string {
    return isDevelopment ? this.publicDir : this.rendererDist;
  }

  /**
   * Get index.html path
   * @returns Path to index.html in renderer dist directory
   */
  public getIndexPath(): string {
    return path.join(this.rendererDist, "index.html");
  }

  /**
   * Get configuration summary for logging
   */
  public getSummary(): Record<string, any> {
    return {
      dirname: this.dirname,
      appRoot: this.appRoot,
      mainDist: this.mainDist,
      rendererDist: this.rendererDist,
      publicDir: this.publicDir,
      preloadPath: this.preloadPath,
    };
  }
}

// Export singleton instance
export const pathConstants = PathConstants.getInstance();
