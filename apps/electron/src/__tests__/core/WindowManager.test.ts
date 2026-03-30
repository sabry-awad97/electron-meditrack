import { describe, it, expect, beforeEach, vi } from "vitest";
import { WindowManager } from "~/core/WindowManager";
import type { IWindowManager } from "~/services/interfaces/IWindowManager";
import { SecurityConfig } from "~/config/SecurityConfig";

// Mock Electron
vi.mock("electron", () => ({
  BrowserWindow: vi.fn(function () {
    return {
      loadURL: vi.fn(),
      loadFile: vi.fn(),
      webContents: {
        on: vi.fn(),
        send: vi.fn(),
        openDevTools: vi.fn(),
      },
      isDestroyed: vi.fn(() => false),
      close: vi.fn(),
      id: 1,
    };
  }),
  Menu: {
    setApplicationMenu: vi.fn(),
  },
  session: {
    defaultSession: {
      webRequest: {
        onHeadersReceived: vi.fn(),
      },
    },
  },
}));

vi.mock("~/utils/Logger");
vi.mock("~/utils/PathConstants", () => ({
  pathConstants: {
    appRoot: "/app",
    getPublicDir: vi.fn(() => "/public"),
    preloadPath: "/preload.js",
    getIndexPath: vi.fn(() => "/index.html"),
  },
}));

describe("WindowManager", () => {
  let manager: IWindowManager;
  let securityConfig: SecurityConfig;

  beforeEach(() => {
    securityConfig = SecurityConfig.getInstance();
    manager = new WindowManager(securityConfig);
  });

  it("should implement IWindowManager interface", () => {
    expect(manager).toBeDefined();
    expect(typeof manager.createMainWindow).toBe("function");
    expect(typeof manager.getMainWindow).toBe("function");
    expect(typeof manager.closeMainWindow).toBe("function");
  });

  it("should create main window", () => {
    const window = manager.createMainWindow();
    expect(window).toBeDefined();
  });

  it("should return null before window is created", () => {
    const window = manager.getMainWindow();
    expect(window).toBeNull();
  });

  it("should return window after creation", () => {
    manager.createMainWindow();
    const window = manager.getMainWindow();
    expect(window).toBeDefined();
  });

  it("should close main window", () => {
    manager.createMainWindow();
    manager.closeMainWindow();
    const window = manager.getMainWindow();
    expect(window).toBeNull();
  });
});
