import { z } from "zod";

/**
 * Password strength requirements
 */
export const PASSWORD_REQUIREMENTS = {
  MIN_LENGTH: 8,
  MAX_LENGTH: 128,
  REQUIRE_UPPERCASE: true,
  REQUIRE_LOWERCASE: true,
  REQUIRE_NUMBER: true,
  REQUIRE_SPECIAL: false, // Optional but allowed
} as const;

/**
 * Common weak passwords to reject
 */
const COMMON_PASSWORDS = [
  "password",
  "password123",
  "12345678",
  "qwerty",
  "abc123",
  "letmein",
  "welcome",
  "monkey",
  "dragon",
  "master",
  "admin",
  "admin123",
];

/**
 * Password strength levels
 */
export enum PasswordStrength {
  WEAK = "weak",
  FAIR = "fair",
  GOOD = "good",
  STRONG = "strong",
}

/**
 * Password strength result
 */
export interface PasswordStrengthResult {
  strength: PasswordStrength;
  score: number; // 0-100
  feedback: string[];
  isValid: boolean;
}

/**
 * Validate password strength
 */
export function validatePasswordStrength(
  password: string,
  username?: string,
): PasswordStrengthResult {
  const feedback: string[] = [];
  let score = 0;

  // Check length
  if (password.length < PASSWORD_REQUIREMENTS.MIN_LENGTH) {
    feedback.push(
      `Password must be at least ${PASSWORD_REQUIREMENTS.MIN_LENGTH} characters`,
    );
  } else {
    score += 20;
    if (password.length >= 12) score += 10;
    if (password.length >= 16) score += 10;
  }

  // Check uppercase
  if (PASSWORD_REQUIREMENTS.REQUIRE_UPPERCASE && !/[A-Z]/.test(password)) {
    feedback.push("Password must contain at least one uppercase letter");
  } else if (/[A-Z]/.test(password)) {
    score += 15;
  }

  // Check lowercase
  if (PASSWORD_REQUIREMENTS.REQUIRE_LOWERCASE && !/[a-z]/.test(password)) {
    feedback.push("Password must contain at least one lowercase letter");
  } else if (/[a-z]/.test(password)) {
    score += 15;
  }

  // Check number
  if (PASSWORD_REQUIREMENTS.REQUIRE_NUMBER && !/\d/.test(password)) {
    feedback.push("Password must contain at least one number");
  } else if (/\d/.test(password)) {
    score += 15;
  }

  // Check special characters (bonus points)
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    score += 15;
    feedback.push("Good! Password contains special characters");
  }

  // Check for common passwords
  if (COMMON_PASSWORDS.includes(password.toLowerCase())) {
    feedback.push("Password is too common. Please choose a stronger password");
    score = Math.min(score, 20);
  }

  // Check if password contains username
  if (username && password.toLowerCase().includes(username.toLowerCase())) {
    feedback.push("Password should not contain your username");
    score = Math.min(score, 30);
  }

  // Check for repeated characters
  if (/(.)\1{2,}/.test(password)) {
    feedback.push("Avoid repeating characters");
    score -= 10;
  }

  // Check for sequential characters
  if (
    /(?:abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|012|123|234|345|456|567|678|789)/i.test(
      password,
    )
  ) {
    feedback.push("Avoid sequential characters");
    score -= 10;
  }

  // Ensure score is within bounds
  score = Math.max(0, Math.min(100, score));

  // Determine strength
  let strength: PasswordStrength;
  if (score < 40) {
    strength = PasswordStrength.WEAK;
  } else if (score < 60) {
    strength = PasswordStrength.FAIR;
  } else if (score < 80) {
    strength = PasswordStrength.GOOD;
  } else {
    strength = PasswordStrength.STRONG;
  }

  // Check if valid (meets minimum requirements)
  const isValid =
    password.length >= PASSWORD_REQUIREMENTS.MIN_LENGTH &&
    password.length <= PASSWORD_REQUIREMENTS.MAX_LENGTH &&
    (!PASSWORD_REQUIREMENTS.REQUIRE_UPPERCASE || /[A-Z]/.test(password)) &&
    (!PASSWORD_REQUIREMENTS.REQUIRE_LOWERCASE || /[a-z]/.test(password)) &&
    (!PASSWORD_REQUIREMENTS.REQUIRE_NUMBER || /\d/.test(password)) &&
    !COMMON_PASSWORDS.includes(password.toLowerCase()) &&
    (!username || !password.toLowerCase().includes(username.toLowerCase()));

  return {
    strength,
    score,
    feedback: feedback.length > 0 ? feedback : ["Password meets requirements"],
    isValid,
  };
}

/**
 * Zod schema for password validation
 */
export const passwordSchema = z
  .string()
  .min(
    PASSWORD_REQUIREMENTS.MIN_LENGTH,
    `Password must be at least ${PASSWORD_REQUIREMENTS.MIN_LENGTH} characters`,
  )
  .max(
    PASSWORD_REQUIREMENTS.MAX_LENGTH,
    `Password must be at most ${PASSWORD_REQUIREMENTS.MAX_LENGTH} characters`,
  )
  .refine(
    (password) => {
      if (!PASSWORD_REQUIREMENTS.REQUIRE_UPPERCASE) return true;
      return /[A-Z]/.test(password);
    },
    { message: "Password must contain at least one uppercase letter" },
  )
  .refine(
    (password) => {
      if (!PASSWORD_REQUIREMENTS.REQUIRE_LOWERCASE) return true;
      return /[a-z]/.test(password);
    },
    { message: "Password must contain at least one lowercase letter" },
  )
  .refine(
    (password) => {
      if (!PASSWORD_REQUIREMENTS.REQUIRE_NUMBER) return true;
      return /\d/.test(password);
    },
    { message: "Password must contain at least one number" },
  )
  .refine((password) => !COMMON_PASSWORDS.includes(password.toLowerCase()), {
    message: "Password is too common. Please choose a stronger password",
  });

/**
 * Zod schema for password with username validation
 */
export const passwordWithUsernameSchema = (username: string) =>
  passwordSchema.refine(
    (password) => !password.toLowerCase().includes(username.toLowerCase()),
    { message: "Password should not contain your username" },
  );
