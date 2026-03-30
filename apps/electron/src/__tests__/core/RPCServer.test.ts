import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { RPCServer } from "~/core/RPCServer";
import type { IRPCServer } from "~/services/interfaces/IRPCServer";

// Hoist mock dependencies
const { mockIpcMain } = vi.hoisted(() => ({
  mockIpcMain: {
    on: vi.fn(),
    removeAllListeners: vi.fn(),
  },
}));

vi.mock("electron", () => ({
  ipcMain: mockIpcMain,
}));

vi.mock("@orpc/server/message-port", () => ({
  RPCHandler: vi.fn(function () {
    return {
      upgrade: vi.fn(),
    };
  }),
}));

vi.mock("@orpc/server", () => ({
  onError: vi.fn((fn) => fn),
}));

vi.mock("~/utils/Logger");

describe("RPCServer", () => {
  let server: IRPCServer;
  const mockRouter = {};

  beforeEach(() => {
    vi.clearAllMocks();
    server = new RPCServer(mockRouter);
  });

  afterEach(() => {
    server.stop();
  });

  it("should implement IRPCServer interface", () => {
    expect(server).toBeDefined();
    expect(typeof server.start).toBe("function");
    expect(typeof server.stop).toBe("function");
  });

  it("should start server and register listener", () => {
    server.start();
    expect(mockIpcMain.on).toHaveBeenCalledWith(
      "start-orpc-server",
      expect.any(Function),
    );
  });

  it("should stop server and remove listeners", () => {
    server.start();
    server.stop();
    expect(mockIpcMain.removeAllListeners).toHaveBeenCalledWith(
      "start-orpc-server",
    );
  });

  it("should handle multiple start/stop cycles", () => {
    server.start();
    server.stop();
    server.start();
    server.stop();
    expect(mockIpcMain.on).toHaveBeenCalledTimes(2);
    expect(mockIpcMain.removeAllListeners).toHaveBeenCalledTimes(2);
  });
});
