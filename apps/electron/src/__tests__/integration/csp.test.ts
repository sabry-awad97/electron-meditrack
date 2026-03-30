import { describe, it, expect, beforeEach, vi } from "vitest";
import { WindowManager } from "~/core/WindowManager";
import { SecurityConfig } from "~/config/SecurityConfig";

// Hoist mock function for onHeadersReceived
const { mockOnHeadersReceived } = vi.hoisted(() => ({
  mockOnHeadersReceived: vi.fn(),
}));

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
        onHeadersReceived: mockOnHeadersReceived,
      },
    },
  },
}));

vi.mock("~/utils/Logger");
vi.mock("~/utils/ErrorHandler");
vi.mock("~/utils/PathConstants", () => ({
  pathConstants: {
    appRoot: "/app",
    getPublicDir: vi.fn(() => "/public"),
    preloadPath: "/preload.js",
    getIndexPath: vi.fn(() => "/index.html"),
  },
}));

describe("CSP Integration", () => {
  let windowManager: WindowManager;
  let securityConfig: SecurityConfig;

  beforeEach(() => {
    vi.clearAllMocks();
    securityConfig = SecurityConfig.getInstance();
    windowManager = new WindowManager(securityConfig);
  });

  it("should apply CSP when creating window", () => {
    windowManager.createMainWindow();
    expect(mockOnHeadersReceived).toHaveBeenCalled();
  });

  it("should use SecurityConfig to get CSP", () => {
    const csp = securityConfig.getCSP();
    expect(csp).toBeDefined();
    expect(typeof csp).toBe("string");
  });

  it("should apply correct CSP headers", () => {
    windowManager.createMainWindow();

    // Get the callback function passed to onHeadersReceived
    const callback = mockOnHeadersReceived.mock.calls[0]?.[0];
    expect(callback).toBeDefined();
    expect(typeof callback).toBe("function");

    // Simulate headers received
    const mockDetails = {
      responseHeaders: {
        "content-type": ["text/html"],
      },
    };

    const mockCallback = vi.fn();
    callback(mockDetails, mockCallback);

    // Verify CSP header was added
    expect(mockCallback).toHaveBeenCalled();
    const result = mockCallback.mock.calls[0]?.[0];
    expect(result.responseHeaders["Content-Security-Policy"]).toBeDefined();
    expect(
      Array.isArray(result.responseHeaders["Content-Security-Policy"]),
    ).toBe(true);
  });

  it("should preserve existing headers when adding CSP", () => {
    windowManager.createMainWindow();

    const callback = mockOnHeadersReceived.mock.calls[0]?.[0];
    const mockDetails = {
      responseHeaders: {
        "content-type": ["text/html"],
        "x-custom-header": ["custom-value"],
      },
    };

    const mockCallback = vi.fn();
    callback(mockDetails, mockCallback);

    const result = mockCallback.mock.calls[0]?.[0];
    expect(result.responseHeaders["content-type"]).toEqual(["text/html"]);
    expect(result.responseHeaders["x-custom-header"]).toEqual(["custom-value"]);
    expect(result.responseHeaders["Content-Security-Policy"]).toBeDefined();
  });
});
