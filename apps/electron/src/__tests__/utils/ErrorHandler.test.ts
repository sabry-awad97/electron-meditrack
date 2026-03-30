import { describe, it, expect, beforeEach, vi } from "vitest";
import { ErrorHandler } from "~/utils/ErrorHandler";
import {
  ApplicationError,
  DatabaseError,
  ErrorCodes,
} from "~/utils/ApplicationError";
import { Logger } from "~/utils/Logger";

describe("ErrorHandler", () => {
  let errorHandler: ErrorHandler;
  let logger: Logger;
  let loggerWarnSpy: any;
  let loggerErrorSpy: any;

  beforeEach(() => {
    logger = new Logger("Test");
    loggerWarnSpy = vi.spyOn(logger, "warn").mockImplementation(() => {});
    loggerErrorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
    errorHandler = new ErrorHandler(logger);
  });

  it("should handle recoverable errors with warn level", () => {
    const error = new ApplicationError("Test error", "TEST_ERROR", true);

    errorHandler.handle(error, "TestContext");

    expect(loggerWarnSpy).toHaveBeenCalled();
    expect(loggerErrorSpy).not.toHaveBeenCalled();
  });

  it("should handle non-recoverable errors with error level", () => {
    const error = new ApplicationError("Test error", "TEST_ERROR", false);

    errorHandler.handle(error, "TestContext");

    expect(loggerErrorSpy).toHaveBeenCalled();
    expect(loggerWarnSpy).not.toHaveBeenCalled();
  });

  it("should rethrow error when rethrow=true", () => {
    const error = new ApplicationError("Test error", "TEST_ERROR");

    expect(() => {
      errorHandler.handle(error, "TestContext", true);
    }).toThrow(error);
  });

  it("should not rethrow error when rethrow=false", () => {
    const error = new ApplicationError("Test error", "TEST_ERROR");

    expect(() => {
      errorHandler.handle(error, "TestContext", false);
    }).not.toThrow();
  });

  it("should normalize generic Error to ApplicationError", () => {
    const error = new Error("Generic error");

    errorHandler.handle(error, "TestContext");

    expect(loggerWarnSpy).toHaveBeenCalled();
  });

  it("should normalize string to ApplicationError", () => {
    errorHandler.handle("String error", "TestContext");

    expect(loggerWarnSpy).toHaveBeenCalled();
  });

  it("should handle async operations successfully", async () => {
    const operation = vi.fn().mockResolvedValue("success");

    const result = await errorHandler.handleAsync(operation, "TestContext");

    expect(result).toBe("success");
    expect(operation).toHaveBeenCalled();
    expect(loggerWarnSpy).not.toHaveBeenCalled();
  });

  it("should handle async operation failures", async () => {
    const error = new ApplicationError("Async error", "TEST_ERROR");
    const operation = vi.fn().mockRejectedValue(error);

    const result = await errorHandler.handleAsync(operation, "TestContext");

    expect(result).toBeUndefined();
    expect(loggerWarnSpy).toHaveBeenCalled();
  });

  it("should call onError callback for async failures", async () => {
    const error = new ApplicationError("Async error", "TEST_ERROR");
    const operation = vi.fn().mockRejectedValue(error);
    const onError = vi.fn();

    await errorHandler.handleAsync(operation, "TestContext", onError);

    expect(onError).toHaveBeenCalledWith(expect.any(ApplicationError));
  });

  it("should create context-specific handler", () => {
    const contextHandler = errorHandler.createContextHandler("SpecificContext");
    const error = new ApplicationError("Test error", "TEST_ERROR");

    contextHandler(error);

    expect(loggerWarnSpy).toHaveBeenCalled();
  });

  it("should log error details", () => {
    const loggerDebugSpy = vi
      .spyOn(logger, "debug")
      .mockImplementation(() => {});
    const cause = new Error("Original error");
    const error = new DatabaseError(
      "Database error",
      ErrorCodes.DB_CONNECTION_FAILED,
      false,
      cause,
    );

    errorHandler.logErrorDetails(error);

    expect(loggerDebugSpy).toHaveBeenCalled();
  });

  it("should include context in error logs", () => {
    const error = new ApplicationError("Test error", "TEST_ERROR");

    errorHandler.handle(error, "MySpecificContext");

    const callArgs = loggerWarnSpy.mock.calls[0];
    expect(callArgs[0]).toContain("MySpecificContext");
  });

  it("should include error code in logs", () => {
    const error = new ApplicationError("Test error", "MY_ERROR_CODE");

    errorHandler.handle(error, "TestContext");

    const callArgs = loggerWarnSpy.mock.calls[0];
    expect(callArgs[2]).toHaveProperty("code", "MY_ERROR_CODE");
  });
});
