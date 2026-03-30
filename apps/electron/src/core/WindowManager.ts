import { BrowserWindow, Menu, session, dialog } from "electron";
import { Logger } from "~/utils/Logger";
import { pathConstants } from "~/utils/PathConstants";
import type {
  IWindowManager,
  WindowConfig,
} from "~/services/interfaces/IWindowManager";
import type { SecurityConfig } from "~/config/SecurityConfig";
import { eventBus } from "~/core/EventBus";
import { WindowError, ErrorCodes } from "~/utils/ApplicationError";
import { ErrorHandler } from "~/utils/ErrorHandler";

export class WindowManager implements IWindowManager {
  private mainWindow: BrowserWindow | null = null;
  private readonly devServerUrl?: string;
  private readonly logger: Logger;
  private readonly securityConfig: SecurityConfig;
  private readonly errorHandler: ErrorHandler;

  constructor(securityConfig: SecurityConfig) {
    this.logger = new Logger("WindowManager");
    this.securityConfig = securityConfig;
    this.errorHandler = new ErrorHandler(this.logger);
    this.devServerUrl = process.env["VITE_DEV_SERVER_URL"];

    // Set environment variables
    process.env.APP_ROOT = pathConstants.appRoot;
    process.env.VITE_PUBLIC = pathConstants.getPublicDir(!!this.devServerUrl);
  }

  private setupCSP(): void {
    const isDev = !!this.devServerUrl;
    const csp = this.securityConfig.getCSP(isDev);

    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          "Content-Security-Policy": [csp],
        },
      });
    });

    this.logger.info(
      `CSP configured for ${isDev ? "development" : "production"} mode`,
    );
  }

  createMainWindow(config?: WindowConfig): BrowserWindow {
    const defaultConfig: WindowConfig = {
      width: 1200,
      height: 800,
      preloadPath: pathConstants.preloadPath,
    };

    const finalConfig = { ...defaultConfig, ...config };

    // Setup CSP before creating window
    this.setupCSP();

    this.mainWindow = new BrowserWindow({
      width: finalConfig.width,
      height: finalConfig.height,
      title: "Meditrack",
      icon: finalConfig.icon,
      titleBarStyle: "hiddenInset", // macOS style with traffic lights
      frame: process.platform === "darwin", // Keep frame on macOS for traffic lights
      webPreferences: {
        preload: finalConfig.preloadPath,
        nodeIntegration: false,
        contextIsolation: true,
        devTools: true, // Always enable DevTools
      },
    });

    // Suppress CSP warning in development since unsafe-eval is required for Vite HMR
    if (this.devServerUrl) {
      process.env.ELECTRON_DISABLE_SECURITY_WARNINGS = "true";
    }

    // Remove the default menu
    Menu.setApplicationMenu(null);

    this.setupWindowEvents();
    this.loadContent();

    // Always open DevTools to see errors
    this.mainWindow.webContents.openDevTools();
    this.logger.info("DevTools opened");

    this.logger.info("Main window created");

    // Publish window:created event
    eventBus.publish("window:created", {
      windowId: this.mainWindow.id,
      timestamp: Date.now(),
    });

    return this.mainWindow;
  }

  private setupWindowEvents(): void {
    if (!this.mainWindow) return;

    this.mainWindow.webContents.on("did-finish-load", () => {
      this.logger.info("Window content loaded");
      this.mainWindow?.webContents.send(
        "main-process-message",
        new Date().toLocaleString(),
      );

      // Inject error handler to show errors in dialog
      this.mainWindow?.webContents.executeJavaScript(`
        window.addEventListener('error', (event) => {
          const errorMsg = event.error ? event.error.stack : event.message;
          console.error('Renderer Error:', errorMsg);
        });
        
        window.addEventListener('unhandledrejection', (event) => {
          console.error('Unhandled Promise Rejection:', event.reason);
        });
      `);
    });

    // Capture console errors from renderer
    this.mainWindow.webContents.on(
      "console-message",
      (event, level, message, line, sourceId) => {
        if (level === 3) {
          // Error level
          this.logger.error(`Renderer error: ${message} (${sourceId}:${line})`);
        }
      },
    );

    // Show dialog for failed loads
    this.mainWindow.webContents.on(
      "did-fail-load",
      (event, errorCode, errorDescription, validatedURL) => {
        this.logger.error(
          `Failed to load: ${errorDescription} (${errorCode}) - ${validatedURL}`,
        );
        dialog.showErrorBox(
          "Failed to Load",
          `Error loading page:\n\n${errorDescription}\n\nURL: ${validatedURL}\n\nError Code: ${errorCode}`,
        );
      },
    );
  }

  private loadContent(): void {
    if (!this.mainWindow) return;

    if (this.devServerUrl) {
      this.logger.info(`Loading dev server: ${this.devServerUrl}`);
      this.mainWindow.loadURL(this.devServerUrl).catch((error) => {
        this.logger.error(`Failed to load dev server: ${error.message}`);
        dialog.showErrorBox(
          "Dev Server Error",
          `Failed to load development server:\n\n${error.message}\n\nURL: ${this.devServerUrl}`,
        );
      });
    } else {
      const indexPath = pathConstants.getIndexPath();
      this.logger.info(`Loading file: ${indexPath}`);
      this.mainWindow.loadFile(indexPath).catch((error) => {
        this.logger.error(`Failed to load file: ${error.message}`);
        dialog.showErrorBox(
          "File Load Error",
          `Failed to load index.html:\n\n${error.message}\n\nPath: ${indexPath}\n\nMake sure the app is built correctly.`,
        );
      });
    }
  }

  getMainWindow(): BrowserWindow | null {
    return this.mainWindow;
  }

  closeMainWindow(): void {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      const windowId = this.mainWindow.id;
      this.mainWindow.close();
      this.mainWindow = null;
      this.logger.info("Main window closed");

      // Publish window:closed event
      eventBus.publish("window:closed", {
        windowId,
        timestamp: Date.now(),
      });
    }
  }
}
