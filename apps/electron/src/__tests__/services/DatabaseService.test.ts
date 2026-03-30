import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { DatabaseService } from "~/services/DatabaseService";
import type { IDatabaseService } from "~/services/interfaces/IDatabaseService";

// Mock dependencies
vi.mock("@meditrack/db", () => ({
  createPrismaClient: vi.fn(() => ({
    $connect: vi.fn().mockResolvedValue(undefined),
    $disconnect: vi.fn().mockResolvedValue(undefined),
  })),
}));

vi.mock("~/config/DatabaseConfig", () => ({
  databaseConfig: {
    validate: vi.fn(),
    getSummary: vi.fn(() => ({ provider: "sqlite" })),
    connection: { provider: "sqlite", url: "file:./test.db" },
    backup: { enabled: false },
    getDatabaseFilePath: vi.fn(() => "./test.db"),
  },
}));

vi.mock("~/utils/Logger");
vi.mock("node:fs");
vi.mock("node:path");

describe("DatabaseService", () => {
  let service: IDatabaseService;

  beforeEach(() => {
    service = new DatabaseService();
  });

  afterEach(async () => {
    if (service.isInitialized()) {
      await service.disconnect();
    }
  });

  it("should implement IDatabaseService interface", () => {
    expect(service).toBeDefined();
    expect(typeof service.initialize).toBe("function");
    expect(typeof service.getClient).toBe("function");
    expect(typeof service.isInitialized).toBe("function");
    expect(typeof service.backup).toBe("function");
    expect(typeof service.disconnect).toBe("function");
    expect(typeof service.getStatistics).toBe("function");
  });

  it("should initialize database successfully", async () => {
    await service.initialize();
    expect(service.isInitialized()).toBe(true);
  });

  it("should throw error when getting client before initialization", () => {
    expect(() => service.getClient()).toThrow(
      "Database not initialized. Call initialize() first.",
    );
  });

  it("should return client after initialization", async () => {
    await service.initialize();
    const client = service.getClient();
    expect(client).toBeDefined();
  });

  it("should disconnect successfully", async () => {
    await service.initialize();
    await service.disconnect();
    expect(service.isInitialized()).toBe(false);
  });
});
