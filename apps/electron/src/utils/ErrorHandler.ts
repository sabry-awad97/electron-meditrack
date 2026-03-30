import type { ILogger } from "~/services/interfaces/ILogger";
import { ApplicationError } from "~/utils/ApplicationError";

/**
 * Error Handler Class
 * Centralized error handling with logging and context
 */
export class ErrorHandler {
  constructor(private readonly logger: ILogger) {}

  /**
   * Handle an error with context
   * @param error The error to handle
   * @param context Additional context about where/why the error occurred
   * @param rethrow Whether to rethrow the error after handling (default: false)
   */
  handle(error: unknown, context: string, rethrow = false): void {
    const appError = this.normalizeError(error);

    // Log with appropriate level based on recoverability
    if (appError.recoverable) {
      this.logger.warn(`Recoverable error in ${context}:`, appError.message, {
        code: appError.code,
        cause: appError.cause?.message,
      });
    } else {
      this.logger.error(
        `Non-recoverable error in ${context}:`,
        appError.message,
        {
          code: appError.code,
          cause: appError.cause?.message,
          stack: appError.stack,
        },
      );
    }

    if (rethrow) {
      throw appError;
    }
  }

  /**
   * Handle an async operation with automatic error handling
   * @param operation The async operation to execute
   * @param context Context description for error logging
   * @param onError Optional callback for custom error handling
   * @returns The result of the operation or undefined if it failed
   */
  async handleAsync<T>(
    operation: () => Promise<T>,
    context: string,
    onError?: (error: ApplicationError) => void,
  ): Promise<T | undefined> {
    try {
      return await operation();
    } catch (error) {
      const appError = this.normalizeError(error);
      this.handle(appError, context);

      if (onError) {
        onError(appError);
      }

      return undefined;
    }
  }

  /**
   * Normalize any error to ApplicationError
   * @param error The error to normalize
   * @returns ApplicationError instance
   */
  private normalizeError(error: unknown): ApplicationError {
    if (error instanceof ApplicationError) {
      return error;
    }

    if (error instanceof Error) {
      return new ApplicationError(error.message, "UNKNOWN_ERROR", true, error);
    }

    return new ApplicationError(String(error), "UNKNOWN_ERROR", true);
  }

  /**
   * Create an error handler for a specific context
   * Useful for creating context-specific handlers
   * @param context The context for this handler
   * @returns A function that handles errors in this context
   */
  createContextHandler(context: string) {
    return (error: unknown, rethrow = false) => {
      this.handle(error, context, rethrow);
    };
  }

  /**
   * Log error details for debugging
   * @param error The error to log
   */
  logErrorDetails(error: ApplicationError): void {
    this.logger.debug("Error details:", {
      name: error.name,
      message: error.message,
      code: error.code,
      recoverable: error.recoverable,
      stack: error.stack,
      cause: error.cause
        ? {
            name: error.cause.name,
            message: error.cause.message,
          }
        : undefined,
    });
  }
}
