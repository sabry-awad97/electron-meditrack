import { app, BrowserWindow } from "electron";
import type { IWindowManager } from "~/services/interfaces/IWindowManager";
import type { IRPCServer } from "~/services/interfaces/IRPCServer";
import type { IDatabaseService } from "~/services/interfaces/IDatabaseService";
import type { ILogger } from "~/services/interfaces/ILogger";
import type { Configuration } from "~/config";
import { eventBus } from "~/core/EventBus";
import { ErrorHandler } from "~/utils/ErrorHandler";

/**
 * Application Class
 * Main application orchestrator using dependency injection
 */
export class Application {
  private readonly errorHandler: ErrorHandler;

  constructor(
    private readonly databaseService: IDatabaseService,
    private readonly windowManager: IWindowManager,
    private readonly rpcServer: IRPCServer,
    private readonly logger: ILogger,
    private readonly config: Configuration,
  ) {
    this.errorHandler = new ErrorHandler(this.logger);
  }

  async initialize(): Promise<void> {
    this.logger.info("Initializing application...");

    // Note: app.whenReady() and userData.load() are called in main.ts before this

    // Validate configuration
    try {
      this.config.validate();
      this.logger.info("Configuration validated successfully");
      this.logger.debug("Configuration summary:", this.config.getSummary());
    } catch (error) {
      this.errorHandler.handle(error, "Application.initialize", true);
    }

    // Initialize database
    try {
      await this.databaseService.initialize();
    } catch (error) {
      this.errorHandler.handle(error, "Application.initialize (database)");
      // Continue without database - app can still function
      this.logger.warn("Application will continue without database");
    }

    this.setupEventHandlers();
    this.rpcServer.start();
    this.windowManager.createMainWindow();

    this.logger.info("Application initialized successfully");

    // Publish application:ready event
    eventBus.publish("application:ready", { timestamp: Date.now() });
  }

  private setupEventHandlers(): void {
    app.on("window-all-closed", () => this.handleWindowsClosed());
    app.on("activate", () => this.handleActivate());
    app.on("before-quit", () => this.handleBeforeQuit());
  }

  private handleWindowsClosed(): void {
    if (process.platform !== "darwin") {
      this.logger.info("All windows closed, quitting application");

      // Graceful shutdown
      this.cleanup().then(() => {
        app.quit();
      });
    }
  }

  private handleActivate(): void {
    if (BrowserWindow.getAllWindows().length === 0) {
      this.logger.info("Activating application, creating window");
      this.windowManager.createMainWindow();
    }
  }

  private handleBeforeQuit(): void {
    this.logger.info("Application shutting down...");

    // Publish application:shutdown event
    eventBus.publish("application:shutdown", { timestamp: Date.now() });

    this.cleanup();
  }

  private async cleanup(): Promise<void> {
    // Disconnect from database
    if (this.databaseService.isInitialized()) {
      try {
        await this.databaseService.disconnect();
        this.logger.info("Database disconnected successfully");
      } catch (error) {
        this.errorHandler.handle(error, "Application.cleanup (database)");
      }
    }

    // Stop RPC server
    try {
      this.rpcServer.stop();
      this.logger.info("RPC server stopped");
    } catch (error) {
      this.errorHandler.handle(error, "Application.cleanup (RPC)");
    }
  }
}
