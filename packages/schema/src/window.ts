import { z } from "zod";

/**
 * Window control action schema
 */
export const windowActionSchema = z.enum(["minimize", "maximize", "close"]);

export type WindowAction = z.infer<typeof windowActionSchema>;

/**
 * Window control response schema
 */
export const windowControlResponseSchema = z.object({
  success: z.boolean(),
  action: windowActionSchema,
});

export type WindowControlResponse = z.infer<typeof windowControlResponseSchema>;
