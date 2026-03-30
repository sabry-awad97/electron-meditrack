import { z } from "zod";

/**
 * System information schema
 */
export const systemInfoSchema = z.object({
  platform: z.string(),
  arch: z.string(),
  version: z.string(),
});

/**
 * Infer TypeScript type from schema
 */
export type SystemInfo = z.infer<typeof systemInfoSchema>;

/**
 * Ping response schema
 */
export const pingResponseSchema = z.string();

export type PingResponse = z.infer<typeof pingResponseSchema>;

/**
 * IP address response schema
 */
export const ipAddressResponseSchema = z.object({
  ipAddress: z.string(),
  type: z.enum(["public", "local"]),
});

export type IPAddressResponse = z.infer<typeof ipAddressResponseSchema>;

/**
 * Device info response schema
 */
export const deviceInfoResponseSchema = z.object({
  deviceId: z.string(),
  deviceName: z.string(),
});

export type DeviceInfoResponse = z.infer<typeof deviceInfoResponseSchema>;
