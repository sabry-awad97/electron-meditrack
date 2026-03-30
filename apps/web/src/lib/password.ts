/**
 * Password Generation Utilities
 *
 * Provides cryptographically secure password generation
 * using the Web Crypto API.
 */

/**
 * Character sets for password generation
 */
const UPPERCASE = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // Removed I, O for readability
const LOWERCASE = "abcdefghijkmnopqrstuvwxyz"; // Removed l for readability
const NUMBERS = "23456789"; // Removed 0, 1 for readability
const SYMBOLS = "!@#$%^&*";

/**
 * Generate a cryptographically secure random integer
 * between 0 (inclusive) and max (exclusive)
 */
function getSecureRandomInt(max: number): number {
  const randomBuffer = new Uint32Array(1);
  crypto.getRandomValues(randomBuffer);
  return randomBuffer[0] % max;
}

/**
 * Generate a cryptographically secure temporary password
 *
 * Password characteristics:
 * - 12-16 characters long (random length for additional security)
 * - Contains uppercase, lowercase, numbers, and symbols
 * - Uses Web Crypto API for cryptographic randomness
 * - Excludes ambiguous characters (I, l, 0, O, 1) for readability
 *
 * @returns A secure temporary password
 *
 * @example
 * ```ts
 * const password = generateSecurePassword();
 * // Returns something like: "Kp7#mN4@xR2q"
 * ```
 */
export function generateSecurePassword(): string {
  // Random length between 12-16 for additional unpredictability
  const length = 12 + getSecureRandomInt(5);

  // Combine all character sets
  const allChars = UPPERCASE + LOWERCASE + NUMBERS + SYMBOLS;

  // Ensure at least one character from each set
  const password: string[] = [
    UPPERCASE[getSecureRandomInt(UPPERCASE.length)],
    LOWERCASE[getSecureRandomInt(LOWERCASE.length)],
    NUMBERS[getSecureRandomInt(NUMBERS.length)],
    SYMBOLS[getSecureRandomInt(SYMBOLS.length)],
  ];

  // Fill remaining length with random characters from all sets
  for (let i = password.length; i < length; i++) {
    password.push(allChars[getSecureRandomInt(allChars.length)]);
  }

  // Shuffle the password array using Fisher-Yates algorithm
  // This ensures the required characters aren't always at the start
  for (let i = password.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1);
    [password[i], password[j]] = [password[j], password[i]];
  }

  return password.join("");
}

/**
 * Generate a memorable but secure passphrase
 *
 * Generates a passphrase in the format: Word-Word-Number-Symbol
 * Example: "Blue-Tiger-47-!"
 *
 * @returns A memorable secure passphrase
 *
 * @example
 * ```ts
 * const passphrase = generateSecurePassphrase();
 * // Returns something like: "Blue-Tiger-47-!"
 * ```
 */
export function generateSecurePassphrase(): string {
  const adjectives = [
    "Quick",
    "Bright",
    "Swift",
    "Bold",
    "Calm",
    "Wise",
    "Brave",
    "Clear",
  ];
  const nouns = [
    "Tiger",
    "Eagle",
    "River",
    "Mountain",
    "Ocean",
    "Forest",
    "Storm",
    "Phoenix",
  ];

  const adjective = adjectives[getSecureRandomInt(adjectives.length)];
  const noun = nouns[getSecureRandomInt(nouns.length)];
  const number = 10 + getSecureRandomInt(90); // 2-digit number
  const symbol = SYMBOLS[getSecureRandomInt(SYMBOLS.length)];

  return `${adjective}-${noun}-${number}${symbol}`;
}

/**
 * Validate password strength
 *
 * Checks if a password meets minimum security requirements:
 * - At least 8 characters
 * - Contains uppercase letter
 * - Contains lowercase letter
 * - Contains number
 * - Contains special character
 *
 * @param password - Password to validate
 * @returns Object with validation result and feedback
 *
 * @example
 * ```ts
 * const result = validatePasswordStrength("weak");
 * // Returns: { isValid: false, feedback: ["Too short", ...] }
 * ```
 */
export function validatePasswordStrength(password: string): {
  isValid: boolean;
  feedback: string[];
} {
  const feedback: string[] = [];

  if (password.length < 8) {
    feedback.push("Password must be at least 8 characters long");
  }

  if (!/[A-Z]/.test(password)) {
    feedback.push("Password must contain at least one uppercase letter");
  }

  if (!/[a-z]/.test(password)) {
    feedback.push("Password must contain at least one lowercase letter");
  }

  if (!/[0-9]/.test(password)) {
    feedback.push("Password must contain at least one number");
  }

  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    feedback.push("Password must contain at least one special character");
  }

  return {
    isValid: feedback.length === 0,
    feedback,
  };
}
