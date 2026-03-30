import type { SystemInfo } from "@meditrack/schema";
import { net } from "electron";
import os from "node:os";
import crypto from "node:crypto";

/**
 * System service implementation
 * Provides system information using Node.js APIs
 */
export class SystemService {
  ping(): string {
    return "pong";
  }

  getSystemInfo(): SystemInfo {
    return {
      platform: process.platform,
      arch: process.arch,
      version: process.version,
    };
  }

  /**
   * Get local IP address (private network IP)
   * Returns the first non-internal IPv4 address found
   */
  getLocalIPAddress(): string {
    const ifaces = os.networkInterfaces();
    const addresses: string[] = [];

    Object.keys(ifaces).forEach((ifname) => {
      ifaces[ifname]?.forEach((iface) => {
        // Skip over internal (i.e. 127.0.0.1) and non-IPv4 addresses
        if ("IPv4" !== iface.family || iface.internal !== false) {
          return;
        }
        addresses.push(iface.address);
      });
    });

    // Return the first non-internal IPv4 address, or localhost as fallback
    return addresses.length > 0 ? addresses[0]! : "127.0.0.1";
  }

  /**
   * Get public IP address using external service
   * Falls back to local IP if external service fails
   */
  async getPublicIP(): Promise<string> {
    try {
      // Use a service that returns the IP as plain text
      const response = await net.fetch("https://api.ipify.org?format=json");
      if (response.ok) {
        const data = (await response.json()) as { ip: string };
        return data.ip;
      } else {
        console.warn("Could not get public IP, falling back to local IP");
        return this.getLocalIPAddress();
      }
    } catch (error) {
      console.error("Failed to fetch public IP:", error);
      return this.getLocalIPAddress();
    }
  }

  /**
   * Get IP address for session tracking
   * Attempts to get public IP, falls back to local IP
   */
  async getIPAddress(): Promise<string> {
    return this.getPublicIP();
  }

  /**
   * Generate a unique device ID based on machine characteristics
   * Uses hostname, platform, and network MAC addresses to create a stable identifier
   */
  getDeviceId(): string {
    const hostname = os.hostname();
    const platform = os.platform();
    const arch = os.arch();

    // Get MAC addresses from network interfaces
    const ifaces = os.networkInterfaces();
    const macAddresses: string[] = [];

    Object.keys(ifaces).forEach((ifname) => {
      ifaces[ifname]?.forEach((iface) => {
        if (iface.mac && iface.mac !== "00:00:00:00:00:00") {
          macAddresses.push(iface.mac);
        }
      });
    });

    // Sort MAC addresses for consistency
    macAddresses.sort();

    // Create a stable hash from machine characteristics
    const machineString = `${hostname}-${platform}-${arch}-${macAddresses.join(",")}`;
    const hash = crypto
      .createHash("sha256")
      .update(machineString)
      .digest("hex");

    // Return first 32 characters as device ID (UUID-like format)
    return `${hash.substring(0, 8)}-${hash.substring(8, 12)}-${hash.substring(12, 16)}-${hash.substring(16, 20)}-${hash.substring(20, 32)}`;
  }

  /**
   * Get human-readable device name
   * Returns hostname with platform info
   */
  getDeviceName(): string {
    const hostname = os.hostname();
    const platform = os.platform();
    const platformNames: Record<string, string> = {
      win32: "Windows",
      darwin: "macOS",
      linux: "Linux",
    };

    const platformName = platformNames[platform] || platform;
    return `${hostname} (${platformName})`;
  }

  /**
   * Get complete device information
   * Returns device ID and device name
   */
  getDeviceInfo(): { deviceId: string; deviceName: string } {
    return {
      deviceId: this.getDeviceId(),
      deviceName: this.getDeviceName(),
    };
  }
}
