import { describe, it, expect, vi } from "vitest";
import { ErrorHandler } from "~/utils/ErrorHandler";
import { DatabaseError, ErrorCodes } from "~/utils/ApplicationError";
import { Logger } from "~/utils/Logger";

// Integration tests for error handling across the application
describe("Error Handling Integration", () => {
  it("should handle database errors consistently", () => {
    const logger = new Logger("Test");
    const errorHandler = new ErrorHandler(logger);
    const loggerErrorSpy = vi
      .spyOn(logger, "error")
      .mockImplementation(() => {});

    const error = new DatabaseError(
      "Connection failed",
      ErrorCodes.DB_CONNECTION_FAILED,
      false,
    );

    errorHandler.handle(error, "DatabaseService.initialize");

    expect(loggerErrorSpy).toHaveBeenCalled();
    const callArgs = loggerErrorSpy.mock.calls[0];
    expect(callArgs?.[0]).toContain("DatabaseService.initialize");
    expect(callArgs?.[2]).toHaveProperty(
      "code",
      ErrorCodes.DB_CONNECTION_FAILED,
    );
  });

  it("should propagate errors through error chain", () => {
    const originalError = new Error("Original error");
    const wrappedError = new DatabaseError(
      "Wrapped error",
      ErrorCodes.DB_INITIALIZATION_FAILED,
      false,
      originalError,
    );

    expect(wrappedError.cause).toBe(originalError);
    expect(wrappedError.message).toBe("Wrapped error");
  });

  it("should handle multiple error types consistently", () => {
    const logger = new Logger("Test");
    const errorHandler = new ErrorHandler(logger);
    const loggerWarnSpy = vi.spyOn(logger, "warn").mockImplementation(() => {});

    // Simulate different error types
    const errors = [
      new DatabaseError("DB error", ErrorCodes.DB_QUERY_FAILED, true),
      new DatabaseError("Backup error", ErrorCodes.DB_BACKUP_FAILED, true),
    ];

    errors.forEach((error) => {
      errorHandler.handle(error, "TestContext");
    });

    expect(loggerWarnSpy).toHaveBeenCalledTimes(2);
  });

  it("should support error recovery patterns", async () => {
    const logger = new Logger("Test");
    const errorHandler = new ErrorHandler(logger);

    let attemptCount = 0;
    const operation = async () => {
      attemptCount++;
      if (attemptCount < 3) {
        throw new DatabaseError(
          "Temporary error",
          ErrorCodes.DB_CONNECTION_FAILED,
          true,
        );
      }
      return "success";
    };

    // Simulate retry logic
    let result;
    for (let i = 0; i < 3; i++) {
      result = await errorHandler.handleAsync(operation, "RetryContext");
      if (result) break;
    }

    expect(result).toBe("success");
    expect(attemptCount).toBe(3);
  });
});
