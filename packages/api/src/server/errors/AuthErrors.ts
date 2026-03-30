/**
 * Authentication Error Classes
 *
 * Custom error types for authentication and authorization failures
 */

/**
 * Base authentication error
 */
export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 401,
  ) {
    super(message);
    this.name = "AuthError";
    Object.setPrototypeOf(this, AuthError.prototype);
  }
}

/**
 * Invalid credentials error (wrong username/password)
 */
export class InvalidCredentialsError extends AuthError {
  constructor(message: string = "Invalid username or password") {
    super(message, "INVALID_CREDENTIALS", 401);
    this.name = "InvalidCredentialsError";
    Object.setPrototypeOf(this, InvalidCredentialsError.prototype);
  }
}

/**
 * Account locked error (too many failed attempts)
 */
export class AccountLockedError extends AuthError {
  constructor(
    message: string = "Account is locked due to too many failed login attempts",
    public readonly lockedUntil: Date,
  ) {
    super(message, "ACCOUNT_LOCKED", 403);
    this.name = "AccountLockedError";
    Object.setPrototypeOf(this, AccountLockedError.prototype);
  }
}

/**
 * Invalid token error (expired or malformed JWT)
 */
export class InvalidTokenError extends AuthError {
  constructor(message: string = "Invalid or expired token") {
    super(message, "INVALID_TOKEN", 401);
    this.name = "InvalidTokenError";
    Object.setPrototypeOf(this, InvalidTokenError.prototype);
  }
}

/**
 * Session not found error
 */
export class SessionNotFoundError extends AuthError {
  constructor(message: string = "Session not found or expired") {
    super(message, "SESSION_NOT_FOUND", 401);
    this.name = "SessionNotFoundError";
    Object.setPrototypeOf(this, SessionNotFoundError.prototype);
  }
}

/**
 * Permission denied error (insufficient permissions)
 */
export class PermissionDeniedError extends AuthError {
  constructor(
    message: string = "Permission denied",
    public readonly requiredPermission: string | null = null,
  ) {
    super(message, "PERMISSION_DENIED", 403);
    this.name = "PermissionDeniedError";
    Object.setPrototypeOf(this, PermissionDeniedError.prototype);
  }
}

/**
 * User not found error
 */
export class UserNotFoundError extends AuthError {
  constructor(message: string = "User not found") {
    super(message, "USER_NOT_FOUND", 404);
    this.name = "UserNotFoundError";
    Object.setPrototypeOf(this, UserNotFoundError.prototype);
  }
}

/**
 * User inactive error (account disabled)
 */
export class UserInactiveError extends AuthError {
  constructor(message: string = "User account is inactive") {
    super(message, "USER_INACTIVE", 403);
    this.name = "UserInactiveError";
    Object.setPrototypeOf(this, UserInactiveError.prototype);
  }
}

/**
 * Password reset token error
 */
export class InvalidPasswordResetTokenError extends AuthError {
  constructor(message: string = "Invalid or expired password reset token") {
    super(message, "INVALID_RESET_TOKEN", 400);
    this.name = "InvalidPasswordResetTokenError";
    Object.setPrototypeOf(this, InvalidPasswordResetTokenError.prototype);
  }
}
