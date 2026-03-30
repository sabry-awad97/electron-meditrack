import type { BrowserWindow } from "electron";

/**
 * Window configuration options
 */
export interface WindowConfig {
  width?: number;
  height?: number;
  icon?: string;
  preloadPath?: string;
}

/**
 * Window Manager Interface
 * Defines the contract for window lifecycle management
 */
export interface IWindowManager {
  /**
   * Create and configure the main application window
   * @param config Optional window configuration
   * @returns The created BrowserWindow instance
   */
  createMainWindow(config?: WindowConfig): BrowserWindow;

  /**
   * Get the main window instance
   * @returns The main BrowserWindow instance or null if not created
   */
  getMainWindow(): BrowserWindow | null;

  /**
   * Close the main window and clean up resources
   */
  closeMainWindow(): void;
}
