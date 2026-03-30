import { describe, it, expect } from "vitest";
import {
  ApplicationError,
  DatabaseError,
  ConfigurationError,
  WindowError,
  RPCError,
  ErrorCodes,
} from "~/utils/ApplicationError";

describe("ApplicationError", () => {
  it("should create an application error with code and recoverability", () => {
    const error = new ApplicationError("Test error", "TEST_ERROR", true);

    expect(error.message).toBe("Test error");
    expect(error.code).toBe("TEST_ERROR");
    expect(error.recoverable).toBe(true);
    expect(error.name).toBe("ApplicationError");
  });

  it("should default to recoverable=true", () => {
    const error = new ApplicationError("Test error", "TEST_ERROR");
    expect(error.recoverable).toBe(true);
  });

  it("should support cause error", () => {
    const cause = new Error("Original error");
    const error = new ApplicationError(
      "Wrapped error",
      "TEST_ERROR",
      true,
      cause,
    );

    expect(error.cause).toBe(cause);
  });

  it("should convert to JSON", () => {
    const cause = new Error("Original error");
    const error = new ApplicationError(
      "Test error",
      "TEST_ERROR",
      false,
      cause,
    );

    const json = error.toJSON();

    expect(json.name).toBe("ApplicationError");
    expect(json.message).toBe("Test error");
    expect(json.code).toBe("TEST_ERROR");
    expect(json.recoverable).toBe(false);
    expect(json.stack).toBeDefined();
    expect(json.cause).toBeDefined();
    expect(json.cause.message).toBe("Original error");
  });

  it("should get user-friendly message", () => {
    const error = new ApplicationError("Test error", "TEST_ERROR");
    expect(error.getUserMessage()).toBe("Test error");
  });
});

describe("DatabaseError", () => {
  it("should create a database error", () => {
    const error = new DatabaseError(
      "Database connection failed",
      ErrorCodes.DB_CONNECTION_FAILED,
      false,
    );

    expect(error.name).toBe("DatabaseError");
    expect(error.message).toBe("Database connection failed");
    expect(error.code).toBe(ErrorCodes.DB_CONNECTION_FAILED);
    expect(error.recoverable).toBe(false);
  });

  it("should default to recoverable=true", () => {
    const error = new DatabaseError(
      "Database error",
      ErrorCodes.DB_QUERY_FAILED,
    );
    expect(error.recoverable).toBe(true);
  });
});

describe("ConfigurationError", () => {
  it("should create a configuration error", () => {
    const error = new ConfigurationError(
      "Invalid configuration",
      ErrorCodes.CONFIG_VALIDATION_FAILED,
    );

    expect(error.name).toBe("ConfigurationError");
    expect(error.message).toBe("Invalid configuration");
    expect(error.code).toBe(ErrorCodes.CONFIG_VALIDATION_FAILED);
    expect(error.recoverable).toBe(false); // Config errors default to non-recoverable
  });
});

describe("WindowError", () => {
  it("should create a window error", () => {
    const error = new WindowError(
      "Window creation failed",
      ErrorCodes.WINDOW_CREATION_FAILED,
      true,
    );

    expect(error.name).toBe("WindowError");
    expect(error.message).toBe("Window creation failed");
    expect(error.code).toBe(ErrorCodes.WINDOW_CREATION_FAILED);
    expect(error.recoverable).toBe(true);
  });
});

describe("RPCError", () => {
  it("should create an RPC error", () => {
    const error = new RPCError(
      "RPC connection failed",
      ErrorCodes.RPC_CONNECTION_FAILED,
      true,
    );

    expect(error.name).toBe("RPCError");
    expect(error.message).toBe("RPC connection failed");
    expect(error.code).toBe(ErrorCodes.RPC_CONNECTION_FAILED);
    expect(error.recoverable).toBe(true);
  });
});

describe("ErrorCodes", () => {
  it("should have database error codes", () => {
    expect(ErrorCodes.DB_CONNECTION_FAILED).toBe("DB_CONNECTION_FAILED");
    expect(ErrorCodes.DB_INITIALIZATION_FAILED).toBe(
      "DB_INITIALIZATION_FAILED",
    );
    expect(ErrorCodes.DB_NOT_INITIALIZED).toBe("DB_NOT_INITIALIZED");
  });

  it("should have configuration error codes", () => {
    expect(ErrorCodes.CONFIG_VALIDATION_FAILED).toBe(
      "CONFIG_VALIDATION_FAILED",
    );
    expect(ErrorCodes.CONFIG_INVALID_VALUE).toBe("CONFIG_INVALID_VALUE");
  });

  it("should have window error codes", () => {
    expect(ErrorCodes.WINDOW_CREATION_FAILED).toBe("WINDOW_CREATION_FAILED");
    expect(ErrorCodes.WINDOW_NOT_FOUND).toBe("WINDOW_NOT_FOUND");
  });

  it("should have RPC error codes", () => {
    expect(ErrorCodes.RPC_CONNECTION_FAILED).toBe("RPC_CONNECTION_FAILED");
    expect(ErrorCodes.RPC_NO_PORT).toBe("RPC_NO_PORT");
  });
});
