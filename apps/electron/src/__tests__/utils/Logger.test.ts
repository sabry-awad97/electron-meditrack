import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { Logger, LogLevel } from "~/utils/Logger";
import type { ILogger } from "~/services/interfaces/ILogger";

describe("Logger", () => {
  let logger: ILogger;
  let consoleLogSpy: any;
  let consoleWarnSpy: any;
  let consoleErrorSpy: any;

  beforeEach(() => {
    logger = new Logger("TestContext");
    consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    consoleWarnSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  it("should implement ILogger interface", () => {
    expect(logger).toBeDefined();
    expect(typeof logger.debug).toBe("function");
    expect(typeof logger.info).toBe("function");
    expect(typeof logger.warn).toBe("function");
    expect(typeof logger.error).toBe("function");
  });

  it("should log debug messages", () => {
    logger.debug("Test debug message");
    expect(consoleLogSpy).toHaveBeenCalled();
    const call = consoleLogSpy.mock.calls[0];
    expect(call[0]).toContain("[DEBUG]");
    expect(call[0]).toContain("[TestContext]");
    expect(call[1]).toBe("Test debug message");
  });

  it("should log info messages", () => {
    logger.info("Test info message");
    expect(consoleLogSpy).toHaveBeenCalled();
    const call = consoleLogSpy.mock.calls[0];
    expect(call[0]).toContain("[INFO]");
    expect(call[0]).toContain("[TestContext]");
    expect(call[1]).toBe("Test info message");
  });

  it("should log warn messages", () => {
    logger.warn("Test warn message");
    expect(consoleWarnSpy).toHaveBeenCalled();
    const call = consoleWarnSpy.mock.calls[0];
    expect(call[0]).toContain("[WARN]");
    expect(call[0]).toContain("[TestContext]");
    expect(call[1]).toBe("Test warn message");
  });

  it("should log error messages", () => {
    logger.error("Test error message");
    expect(consoleErrorSpy).toHaveBeenCalled();
    const call = consoleErrorSpy.mock.calls[0];
    expect(call[0]).toContain("[ERROR]");
    expect(call[0]).toContain("[TestContext]");
    expect(call[1]).toBe("Test error message");
  });

  it("should log additional arguments", () => {
    const obj = { key: "value" };
    logger.info("Message with object", obj);
    expect(consoleLogSpy).toHaveBeenCalled();
    const call = consoleLogSpy.mock.calls[0];
    expect(call[2]).toEqual(obj);
  });
});
