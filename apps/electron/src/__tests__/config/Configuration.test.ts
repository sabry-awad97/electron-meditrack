import { describe, it, expect, beforeEach, vi } from "vitest";
import { Configuration } from "~/config";

// Mock all config dependencies
vi.mock("~/config/AppConfig", () => ({
  AppConfig: vi.fn(),
  appConfig: {
    window: { width: 1200, height: 800 },
    rpc: { channelName: "test-channel" },
    isDevelopment: true,
  },
}));

vi.mock("~/config/DatabaseConfig", () => ({
  DatabaseConfig: vi.fn(),
  databaseConfig: {
    validate: vi.fn(),
    getSummary: vi.fn(() => ({
      provider: "sqlite",
      timeout: 5000,
    })),
    connection: { provider: "sqlite" },
  },
}));

vi.mock("~/config/SecurityConfig", () => ({
  SecurityConfig: vi.fn(),
  securityConfig: {
    validate: vi.fn(),
    getSummary: vi.fn(() => ({
      isDevelopment: true,
      cspLength: { development: 200, production: 150 },
    })),
    isDevelopment: true,
  },
}));

vi.mock("~/utils/PathConstants", () => ({
  PathConstants: vi.fn(),
  pathConstants: {
    appRoot: "/app",
    mainDist: "/app/dist-electron",
    rendererDist: "/app/dist",
    preloadPath: "/app/dist-electron/preload.mjs",
  },
}));

describe("Configuration", () => {
  let config: Configuration;

  beforeEach(() => {
    vi.clearAllMocks();
    config = Configuration.getInstance();
  });

  it("should be a singleton", () => {
    const instance1 = Configuration.getInstance();
    const instance2 = Configuration.getInstance();
    expect(instance1).toBe(instance2);
  });

  it("should aggregate all configuration instances", () => {
    expect(config.app).toBeDefined();
    expect(config.database).toBeDefined();
    expect(config.security).toBeDefined();
    expect(config.paths).toBeDefined();
  });

  it("should validate all configurations successfully", () => {
    expect(() => config.validate()).not.toThrow();
    expect(config.database.validate).toHaveBeenCalled();
    expect(config.security.validate).toHaveBeenCalled();
  });

  it("should throw error if database validation fails", () => {
    const mockError = new Error("Database validation failed");
    vi.mocked(config.database.validate).mockImplementationOnce(() => {
      throw mockError;
    });

    expect(() => config.validate()).toThrow("Configuration validation failed");
  });

  it("should throw error if security validation fails", () => {
    const mockError = new Error("Security validation failed");
    vi.mocked(config.security.validate).mockImplementationOnce(() => {
      throw mockError;
    });

    expect(() => config.validate()).toThrow("Configuration validation failed");
  });

  it("should aggregate errors from multiple failed validations", () => {
    vi.mocked(config.database.validate).mockImplementationOnce(() => {
      throw new Error("Database error");
    });
    vi.mocked(config.security.validate).mockImplementationOnce(() => {
      throw new Error("Security error");
    });

    expect(() => config.validate()).toThrow();

    try {
      config.validate();
    } catch (error: any) {
      expect(error.message).toContain("Database error");
      expect(error.message).toContain("Security error");
    }
  });

  it("should provide aggregated configuration summary", () => {
    const summary = config.getSummary();

    expect(summary).toBeDefined();
    expect(summary.app).toBeDefined();
    expect(summary.database).toBeDefined();
    expect(summary.security).toBeDefined();
    expect(summary.paths).toBeDefined();

    expect(config.database.getSummary).toHaveBeenCalled();
    expect(config.security.getSummary).toHaveBeenCalled();
  });

  it("should expose isDevelopment convenience property", () => {
    expect(config.isDevelopment).toBeDefined();
    expect(typeof config.isDevelopment).toBe("boolean");
  });

  it("summary should include app configuration", () => {
    const summary = config.getSummary();
    expect(summary.app.window).toBeDefined();
    expect(summary.app.rpc).toBeDefined();
    expect(summary.app.isDevelopment).toBeDefined();
  });

  it("summary should include paths configuration", () => {
    const summary = config.getSummary();
    expect(summary.paths.appRoot).toBeDefined();
    expect(summary.paths.mainDist).toBeDefined();
    expect(summary.paths.rendererDist).toBeDefined();
    expect(summary.paths.preloadPath).toBeDefined();
  });
});
