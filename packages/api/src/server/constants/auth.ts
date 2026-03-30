/**
 * Authentication Constants
 *
 * Centralized configuration for authentication and security settings
 */

/**
 * Password hashing configuration
 */
export const PASSWORD_CONFIG = {
  /** bcrypt salt rounds (12 rounds as per security requirements) */
  SALT_ROUNDS: 12,
  /** Minimum password length */
  MIN_LENGTH: 8,
  /** Maximum password length */
  MAX_LENGTH: 128,
} as const;

/**
 * PIN configuration for quick switch
 */
export const PIN_CONFIG = {
  /** Minimum PIN length */
  MIN_LENGTH: 4,
  /** Maximum PIN length */
  MAX_LENGTH: 6,
  /** bcryptjs salt rounds for PIN hashing */
  SALT_ROUNDS: 10,
} as const;

/**
 * JWT token configuration
 */
export const JWT_CONFIG = {
  /** Token expiration time (8 hours) */
  EXPIRES_IN: "8h",
  /** Token expiration in milliseconds */
  EXPIRES_IN_MS: 8 * 60 * 60 * 1000,
  /** Token issuer */
  ISSUER: "meditrack-pos",
  /** Token audience */
  AUDIENCE: "meditrack-users",
} as const;

/**
 * Session configuration
 */
export const SESSION_CONFIG = {
  /** Session timeout warning (5 minutes before expiry) */
  WARNING_BEFORE_EXPIRY_MS: 5 * 60 * 1000,
  /** Session inactivity timeout (30 minutes) */
  INACTIVITY_TIMEOUT_MS: 30 * 60 * 1000,
  /** Maximum concurrent sessions per user */
  MAX_CONCURRENT_SESSIONS: 3,
} as const;

/**
 * Account lockout configuration
 */
export const LOCKOUT_CONFIG = {
  /** Maximum failed login attempts before lockout */
  MAX_FAILED_ATTEMPTS: 5,
  /** Lockout duration in milliseconds (15 minutes) */
  LOCKOUT_DURATION_MS: 15 * 60 * 1000,
  /** Reset failed attempts counter after successful login */
  RESET_ON_SUCCESS: true,
} as const;

/**
 * Audit log configuration
 */
export const AUDIT_CONFIG = {
  /** Audit log retention period (2 years) */
  RETENTION_DAYS: 730,
  /** Batch size for audit log queries */
  QUERY_BATCH_SIZE: 1000,
  /** Maximum export size */
  MAX_EXPORT_SIZE: 10000,
} as const;

/**
 * Permission cache configuration
 */
export const PERMISSION_CACHE_CONFIG = {
  /** Cache TTL in milliseconds (5 minutes) */
  TTL_MS: 5 * 60 * 1000,
  /** Maximum cache size (number of entries) */
  MAX_SIZE: 1000,
} as const;

/**
 * Rate limiting configuration
 */
export const RATE_LIMIT_CONFIG = {
  /** Maximum login attempts per IP per window */
  MAX_LOGIN_ATTEMPTS: 10,
  /** Rate limit window in milliseconds (15 minutes) */
  WINDOW_MS: 15 * 60 * 1000,
} as const;

/**
 * Password reset configuration
 */
export const PASSWORD_RESET_CONFIG = {
  /** Token expiration time (1 hour) */
  TOKEN_EXPIRES_IN_MS: 60 * 60 * 1000,
  /** Token length (bytes, will be hex encoded to 2x length) */
  TOKEN_LENGTH: 32,
} as const;
