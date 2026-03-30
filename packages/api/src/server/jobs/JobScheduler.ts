import { Logger } from "@meditrack/logger";
import type { DatabaseServices } from "../initialization";
import { cleanupPasswordResetTokens } from "./cleanupPasswordResetTokens";

const logger = new Logger("JobScheduler");

/**
 * Job Scheduler
 * Manages scheduled background jobs for the application
 */
export class JobScheduler {
  private intervals: NodeJS.Timeout[] = [];
  private isRunning = false;

  constructor(private services: DatabaseServices) {}

  /**
   * Start all scheduled jobs
   */
  start(): void {
    if (this.isRunning) {
      logger.warn("Job scheduler is already running");
      return;
    }

    logger.info("Starting job scheduler");

    // Schedule password reset token cleanup (runs every hour)
    const cleanupInterval = setInterval(
      () => {
        this.runJob("Password Reset Token Cleanup", () =>
          cleanupPasswordResetTokens(this.services.passwordResetService),
        );
      },
      60 * 60 * 1000, // 1 hour
    );

    this.intervals.push(cleanupInterval);

    // Run cleanup immediately on startup
    this.runJob("Password Reset Token Cleanup (Initial)", () =>
      cleanupPasswordResetTokens(this.services.passwordResetService),
    );

    this.isRunning = true;
    logger.info("Job scheduler started successfully");
  }

  /**
   * Stop all scheduled jobs
   */
  stop(): void {
    if (!this.isRunning) {
      return;
    }

    logger.info("Stopping job scheduler");

    for (const interval of this.intervals) {
      clearInterval(interval);
    }

    this.intervals = [];
    this.isRunning = false;

    logger.info("Job scheduler stopped");
  }

  /**
   * Run a job with error handling and logging
   */
  private async runJob(
    jobName: string,
    jobFn: () => Promise<void>,
  ): Promise<void> {
    try {
      logger.info(`Running job: ${jobName}`);
      await jobFn();
      logger.info(`Job completed successfully: ${jobName}`);
    } catch (error) {
      logger.error(`Job failed: ${jobName}`, { error });
    }
  }
}
