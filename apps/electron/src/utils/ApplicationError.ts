/**
 * Application Error Class
 * Base class for all application errors with error codes and recoverability flags
 */
export class ApplicationError extends Error {
  /**
   * Create an application error
   * @param message Human-readable error message
   * @param code Error code for categorization (e.g., "DB_CONNECTION_FAILED")
   * @param recoverable Whether the error is recoverable (default: true)
   * @param cause Original error that caused this error (optional)
   */
  constructor(
    message: string,
    public readonly code: string,
    public readonly recoverable: boolean = true,
    public readonly cause?: Error,
  ) {
    super(message);
    this.name = "ApplicationError";

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ApplicationError);
    }
  }

  /**
   * Convert error to JSON for logging
   */
  toJSON(): Record<string, any> {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      recoverable: this.recoverable,
      stack: this.stack,
      cause: this.cause
        ? {
            name: this.cause.name,
            message: this.cause.message,
            stack: this.cause.stack,
          }
        : undefined,
    };
  }

  /**
   * Get a user-friendly error message
   */
  getUserMessage(): string {
    return this.message;
  }
}

/**
 * Database Error
 * Errors related to database operations
 */
export class DatabaseError extends ApplicationError {
  constructor(
    message: string,
    code: string,
    recoverable = true,
    cause?: Error,
  ) {
    super(message, code, recoverable, cause);
    this.name = "DatabaseError";
  }
}

/**
 * Configuration Error
 * Errors related to configuration validation
 */
export class ConfigurationError extends ApplicationError {
  constructor(
    message: string,
    code: string,
    recoverable = false,
    cause?: Error,
  ) {
    super(message, code, recoverable, cause);
    this.name = "ConfigurationError";
  }
}

/**
 * Window Error
 * Errors related to window management
 */
export class WindowError extends ApplicationError {
  constructor(
    message: string,
    code: string,
    recoverable = true,
    cause?: Error,
  ) {
    super(message, code, recoverable, cause);
    this.name = "WindowError";
  }
}

/**
 * RPC Error
 * Errors related to IPC/RPC communication
 */
export class RPCError extends ApplicationError {
  constructor(
    message: string,
    code: string,
    recoverable = true,
    cause?: Error,
  ) {
    super(message, code, recoverable, cause);
    this.name = "RPCError";
  }
}

/**
 * Error codes for categorization
 */
export const ErrorCodes = {
  // Database errors
  DB_CONNECTION_FAILED: "DB_CONNECTION_FAILED",
  DB_INITIALIZATION_FAILED: "DB_INITIALIZATION_FAILED",
  DB_QUERY_FAILED: "DB_QUERY_FAILED",
  DB_NOT_INITIALIZED: "DB_NOT_INITIALIZED",
  DB_BACKUP_FAILED: "DB_BACKUP_FAILED",

  // Configuration errors
  CONFIG_VALIDATION_FAILED: "CONFIG_VALIDATION_FAILED",
  CONFIG_INVALID_VALUE: "CONFIG_INVALID_VALUE",
  CONFIG_MISSING_REQUIRED: "CONFIG_MISSING_REQUIRED",
  CONFIG_LOAD_FAILED: "CONFIG_LOAD_FAILED",
  CONFIG_SAVE_FAILED: "CONFIG_SAVE_FAILED",
  CONFIG_ENCRYPTION_FAILED: "CONFIG_ENCRYPTION_FAILED",

  // Window errors
  WINDOW_CREATION_FAILED: "WINDOW_CREATION_FAILED",
  WINDOW_NOT_FOUND: "WINDOW_NOT_FOUND",

  // RPC errors
  RPC_CONNECTION_FAILED: "RPC_CONNECTION_FAILED",
  RPC_NO_PORT: "RPC_NO_PORT",

  // General errors
  UNKNOWN_ERROR: "UNKNOWN_ERROR",
} as const;
