import { BrowserWindow } from "electron";
import type { WindowAction, WindowControlResponse } from "@meditrack/schema";

/**
 * Window service implementation
 * Provides window control operations
 */
export class WindowService {
  controlWindow(action: WindowAction): WindowControlResponse {
    const window = BrowserWindow.getFocusedWindow();

    if (!window) {
      return {
        success: false,
        action,
      };
    }

    try {
      switch (action) {
        case "minimize":
          window.minimize();
          break;
        case "maximize":
          if (window.isMaximized()) {
            window.unmaximize();
          } else {
            window.maximize();
          }
          break;
        case "close":
          window.close();
          break;
      }

      return {
        success: true,
        action,
      };
    } catch (error) {
      console.error(`Failed to ${action} window:`, error);
      return {
        success: false,
        action,
      };
    }
  }
}
