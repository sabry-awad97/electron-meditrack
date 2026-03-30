import { app } from "electron";
import { Application } from "~/core/Application";
import { WindowManager } from "~/core/WindowManager";
import { RPCServer } from "~/core/RPCServer";
import { DatabaseService } from "~/services/DatabaseService";
import { Logger } from "~/utils/Logger";
import { securityConfig } from "~/config/SecurityConfig";
import { configuration } from "~/config";
import { databaseConfig } from "~/config/DatabaseConfig";
import { databasePathService } from "~/services/DatabasePathService";
import {
  createRouter,
  initializeDatabase,
  JobScheduler,
} from "@meditrack/api/server";

// Set app name before any app.getPath() calls
app.setName("meditrack");

// Instantiate dependencies
const logger = new Logger("Application");
const databaseService = new DatabaseService();
const windowManager = new WindowManager(securityConfig);

// Initialize database and create router with services
async function initializeApp() {
  try {
    // Wait for app to be ready (required for safeStorage)
    await app.whenReady();

    // Load user data config first
    try {
      await configuration.userData.load();
      logger.info("User data config loaded");

      // Update database paths if user has custom database URL
      const userDbUrl = configuration.userData.database.url;
      if (userDbUrl) {
        logger.info("Using custom database URL from user config");
        databaseConfig.updatePaths(userDbUrl);
      }
    } catch (error) {
      logger.warn("Failed to load user data config, using defaults", error);
    }

    // Get validated paths from centralized service
    const userDbUrl = configuration.userData.database.url;
    const paths = databasePathService.getPaths(userDbUrl);

    logger.info(
      "Database paths resolved:",
      databasePathService.getSummary(paths),
    );

    // Initialize database services with validated database URL
    const dbServices = await initializeDatabase(paths.databaseUrl);

    // Create router with database services
    const router = createRouter(dbServices);

    // Create and start job scheduler for background tasks
    const jobScheduler = new JobScheduler(dbServices);
    jobScheduler.start();
    logger.info("Background job scheduler started");

    // Create RPC server with router
    const rpcServer = new RPCServer(router);

    // Bootstrap the application with dependency injection
    const application = new Application(
      databaseService,
      windowManager,
      rpcServer,
      logger,
      configuration,
    );

    await application.initialize();
  } catch (error) {
    console.error("Failed to initialize application:", error);
    process.exit(1);
  }
}

initializeApp();
