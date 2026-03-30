import { os } from "@orpc/server";
import {
  pingResponseSchema,
  systemInfoSchema,
  ipAddressResponseSchema,
  deviceInfoResponseSchema,
} from "@meditrack/schema";
import type { SystemService } from "../services/SystemService";

/**
 * System router factory
 * Creates router with injected SystemService
 */
export function createSystemRouter(systemService: SystemService) {
  return os.router({
    /**
     * Ping endpoint for health checks
     */
    ping: os.output(pingResponseSchema).handler(() => systemService.ping()),

    /**
     * Get system information
     * Returns platform, architecture, and Node.js version
     */
    getSystemInfo: os
      .output(systemInfoSchema)
      .handler(() => systemService.getSystemInfo()),

    /**
     * Get IP address
     * Attempts to get public IP, falls back to local IP
     * Returns IP address with type (public/local)
     */
    getIPAddress: os.output(ipAddressResponseSchema).handler(async () => {
      const ipAddress = await systemService.getIPAddress();
      return {
        ipAddress,
        type:
          ipAddress.startsWith("192.168.") ||
          ipAddress.startsWith("10.") ||
          ipAddress.startsWith("172.") ||
          ipAddress === "127.0.0.1"
            ? ("local" as const)
            : ("public" as const),
      };
    }),

    /**
     * Get device information
     * Returns stable device ID and human-readable device name
     */
    getDeviceInfo: os
      .output(deviceInfoResponseSchema)
      .handler(() => systemService.getDeviceInfo()),
  });
}
