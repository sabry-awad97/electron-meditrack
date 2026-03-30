import { describe, it, expect, beforeEach, vi } from "vitest";
import { SecurityConfig } from "~/config/SecurityConfig";

describe("SecurityConfig", () => {
  let config: SecurityConfig;

  beforeEach(() => {
    config = SecurityConfig.getInstance();
  });

  it("should be a singleton", () => {
    const instance1 = SecurityConfig.getInstance();
    const instance2 = SecurityConfig.getInstance();
    expect(instance1).toBe(instance2);
  });

  it("should have development and production CSP", () => {
    expect(config.csp.development).toBeDefined();
    expect(config.csp.production).toBeDefined();
    expect(typeof config.csp.development).toBe("string");
    expect(typeof config.csp.production).toBe("string");
  });

  it("should return development CSP when isDevelopment is true", () => {
    const csp = config.getCSP(true);
    expect(csp).toBe(config.csp.development);
  });

  it("should return production CSP when isDevelopment is false", () => {
    const csp = config.getCSP(false);
    expect(csp).toBe(config.csp.production);
  });

  it("should use environment-based CSP when no parameter provided", () => {
    const csp = config.getCSP();
    expect(csp).toBeDefined();
    expect(typeof csp).toBe("string");
  });

  it("development CSP should include unsafe-eval for Vite HMR", () => {
    expect(config.csp.development).toContain("'unsafe-eval'");
  });

  it("production CSP should NOT include unsafe-eval", () => {
    expect(config.csp.production).not.toContain("'unsafe-eval'");
  });

  it("both CSPs should include default-src 'self'", () => {
    expect(config.csp.development).toContain("default-src 'self'");
    expect(config.csp.production).toContain("default-src 'self'");
  });

  it("development CSP should allow localhost connections", () => {
    expect(config.csp.development).toContain("ws://localhost:*");
    expect(config.csp.development).toContain("http://localhost:*");
  });

  it("production CSP should NOT allow localhost connections", () => {
    expect(config.csp.production).not.toContain("ws://localhost:*");
    expect(config.csp.production).not.toContain("http://localhost:*");
  });

  it("should validate successfully with valid configuration", () => {
    expect(() => config.validate()).not.toThrow();
  });

  it("should provide configuration summary", () => {
    const summary = config.getSummary();
    expect(summary).toBeDefined();
    expect(summary.isDevelopment).toBeDefined();
    expect(summary.cspLength).toBeDefined();
    expect(summary.cspLength.development).toBeGreaterThan(0);
    expect(summary.cspLength.production).toBeGreaterThan(0);
  });

  it("CSP strings should be properly formatted", () => {
    expect(config.csp.development).toContain("; ");
    expect(config.csp.production).toContain("; ");
  });
});
