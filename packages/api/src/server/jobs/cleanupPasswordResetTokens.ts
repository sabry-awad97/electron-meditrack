import { Logger } from "@meditrack/logger";
import type { PasswordResetDataService } from "@meditrack/db";

const logger = new Logger("CleanupPasswordResetTokens");

export async function cleanupPasswordResetTokens(
  passwordResetService: PasswordResetDataService,
): Promise<void> {
  try {
    logger.info("Starting password reset token cleanup");

    const deletedCount = await passwordResetService.deleteExpired();

    logger.info(
      `Successfully deleted ${deletedCount} expired password reset token(s)`,
    );
  } catch (error) {
    logger.error("Failed to cleanup password reset tokens", { error });
    throw error;
  }
}
