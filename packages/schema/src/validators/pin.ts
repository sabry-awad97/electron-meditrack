import { z } from "zod";

/**
 * PIN requirements
 */
export const PIN_REQUIREMENTS = {
  MIN_LENGTH: 4,
  MAX_LENGTH: 6,
  NUMERIC_ONLY: true,
} as const;

/**
 * Common weak PINs to reject
 */
const WEAK_PINS = [
  "0000",
  "1111",
  "2222",
  "3333",
  "4444",
  "5555",
  "6666",
  "7777",
  "8888",
  "9999",
  "1234",
  "4321",
  "1212",
  "2121",
  "0123",
  "3210",
  "123456",
  "654321",
];

/**
 * PIN strength levels
 */
export enum PinStrength {
  WEAK = "weak",
  FAIR = "fair",
  GOOD = "good",
  STRONG = "strong",
}

/**
 * PIN strength result
 */
export interface PinStrengthResult {
  strength: PinStrength;
  score: number; // 0-100
  feedback: string[];
  isValid: boolean;
}

/**
 * Validate PIN strength
 */
export function validatePinStrength(pin: string): PinStrengthResult {
  const feedback: string[] = [];
  let score = 0;

  // Check length
  if (pin.length < PIN_REQUIREMENTS.MIN_LENGTH) {
    feedback.push(`PIN must be at least ${PIN_REQUIREMENTS.MIN_LENGTH} digits`);
  } else if (pin.length > PIN_REQUIREMENTS.MAX_LENGTH) {
    feedback.push(`PIN must be at most ${PIN_REQUIREMENTS.MAX_LENGTH} digits`);
  } else {
    score += 30;
    if (pin.length >= 6) score += 20;
  }

  // Check numeric only
  if (PIN_REQUIREMENTS.NUMERIC_ONLY && !/^\d+$/.test(pin)) {
    feedback.push("PIN must contain only digits");
  } else if (/^\d+$/.test(pin)) {
    score += 20;
  }

  // Check for weak PINs
  if (WEAK_PINS.includes(pin)) {
    feedback.push("PIN is too common. Please choose a different PIN");
    score = Math.min(score, 20);
  }

  // Check for repeated digits
  if (/(\d)\1{2,}/.test(pin)) {
    feedback.push("Avoid repeating digits (e.g., 1111, 2222)");
    score -= 15;
  }

  // Check for sequential digits
  if (
    /(0123|1234|2345|3456|4567|5678|6789|9876|8765|7654|6543|5432|4321|3210)/.test(
      pin,
    )
  ) {
    feedback.push("Avoid sequential digits (e.g., 1234, 4321)");
    score -= 15;
  }

  // Check for simple patterns
  if (/^(\d)\1*$/.test(pin)) {
    feedback.push("Avoid using the same digit repeatedly");
    score = Math.min(score, 10);
  }

  // Bonus for variety of digits
  const uniqueDigits = new Set(pin.split("")).size;
  if (uniqueDigits >= 4) {
    score += 15;
    feedback.push("Good! PIN has variety of digits");
  } else if (uniqueDigits <= 2) {
    feedback.push("Use more variety of digits");
    score -= 10;
  }

  // Ensure score is within bounds
  score = Math.max(0, Math.min(100, score));

  // Determine strength
  let strength: PinStrength;
  if (score < 30) {
    strength = PinStrength.WEAK;
  } else if (score < 50) {
    strength = PinStrength.FAIR;
  } else if (score < 70) {
    strength = PinStrength.GOOD;
  } else {
    strength = PinStrength.STRONG;
  }

  // Check if valid (meets minimum requirements)
  const isValid =
    pin.length >= PIN_REQUIREMENTS.MIN_LENGTH &&
    pin.length <= PIN_REQUIREMENTS.MAX_LENGTH &&
    (!PIN_REQUIREMENTS.NUMERIC_ONLY || /^\d+$/.test(pin)) &&
    !WEAK_PINS.includes(pin);

  return {
    strength,
    score,
    feedback: feedback.length > 0 ? feedback : ["PIN meets requirements"],
    isValid,
  };
}

/**
 * Zod schema for PIN validation
 */
export const pinSchema = z
  .string()
  .min(
    PIN_REQUIREMENTS.MIN_LENGTH,
    `PIN must be at least ${PIN_REQUIREMENTS.MIN_LENGTH} digits`,
  )
  .max(
    PIN_REQUIREMENTS.MAX_LENGTH,
    `PIN must be at most ${PIN_REQUIREMENTS.MAX_LENGTH} digits`,
  )
  .regex(/^\d+$/, "PIN must contain only digits")
  .refine((pin) => !WEAK_PINS.includes(pin), {
    message: "PIN is too common. Please choose a different PIN",
  });
